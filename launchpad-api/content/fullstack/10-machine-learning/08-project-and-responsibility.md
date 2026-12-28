---
title: Project and Responsibility
minutes: 45
---
In this final lesson you will build a complete pass or fail predictor from raw table to saved model, using a scikit-learn `Pipeline` so that every step is repeatable. Then we talk about the part that matters just as much: bias, fairness, privacy, and what to learn next.

## The plan

Every machine learning project follows the same steps.

1. Define the question and the label: will this student pass (1) or fail (0)?
2. Collect and inspect the data.
3. Split into training and test sets.
4. Build a pipeline that cleans, scales, encodes and predicts.
5. Evaluate with the right metrics and tune with cross validation.
6. Save the model so an app can use it.
7. Check fairness and privacy before anyone relies on it.

## The data

We invent 200 students. For each we know weekly study hours, attendance percent, a quiz mark out of 10 and the track (science or social). We also remove 12 attendance values, because real data has gaps.

```python
import numpy as np
import pandas as pd

rng = np.random.default_rng(42)
n = 200
df = pd.DataFrame({
    "hours": rng.uniform(0, 14, n).round(1),
    "attendance": rng.uniform(40, 100, n).round(0),
    "quiz": rng.uniform(2, 10, n).round(1),
    "track": rng.choice(["science", "social"], n),
})
score = (3 * df["hours"] + 0.25 * df["attendance"]
         + 2.5 * df["quiz"] + rng.normal(0, 7, n))
df["passed"] = (score > 55).astype(int)
df.loc[rng.choice(n, 12, replace=False), "attendance"] = np.nan

print(df.head())
print(df["passed"].value_counts())
```

```text
   hours  attendance  quiz    track  passed
0   10.8        87.0   4.4   social       1
1    6.1        98.0   9.3  science       1
2   12.0        70.0   8.3   social       1
3    9.8        49.0   2.9   social       1
4    1.3        41.0  10.0   social       0
passed
0    114
1     86
Name: count, dtype: int64
```

There are 114 fails and 86 passes, which is fairly balanced. Now split. We use `stratify=y` so both sets keep the same share of passes.

```python
from sklearn.model_selection import train_test_split

X = df.drop(columns="passed")
y = df["passed"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=0, stratify=y)
print(len(X_train), len(X_test))
```

```text
150 50
```

## What a Pipeline is

A **Pipeline** chains steps into one object. Each step except the last transforms the data. The last step is the model. You call `fit` once and every step is fitted on the training data only, in order. You call `predict` and the new data passes through the same steps.

This solves the data leakage problem from lesson 2. Inside cross validation, the scaler and imputer are refitted on each training fold, so no test rows leak in.

```python
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression

simple = Pipeline([
    ("scale", StandardScaler()),
    ("model", LogisticRegression()),
])
print(simple.named_steps.keys())
```

```text
dict_keys(['scale', 'model'])
```

Each step is a pair: a name you choose and an object. The names matter later, when tuning (`model__C`).

## Different steps for different columns

Our table has numbers with gaps and one text column. They need different treatment, so we use a **ColumnTransformer**. It applies one recipe to some columns and another recipe to the rest.

```python
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import OneHotEncoder

numbers = ["hours", "attendance", "quiz"]
words = ["track"]

prep = ColumnTransformer([
    ("num", Pipeline([
        ("fill", SimpleImputer(strategy="median")),
        ("scale", StandardScaler()),
    ]), numbers),
    ("cat", OneHotEncoder(handle_unknown="ignore"), words),
])

pipe = Pipeline([("prep", prep), ("model", LogisticRegression())])
pipe.fit(X_train, y_train)
print(round(pipe.score(X_train, y_train), 3))
print(round(pipe.score(X_test, y_test), 3))
```

```text
0.847
0.86
```

- Numbers are first filled with the median, then scaled.
- The text column is one hot encoded. `handle_unknown="ignore"` stops a crash if a new track appears later.
- One `fit` call trains everything. One `score` call applies all steps and then the model.

Training and test scores are close, so there is no sign of overfitting.

## Evaluate and tune

Accuracy is not enough, so we use cross validation and the full report. First tune the regularization strength `C` from lesson 7.

```python
from sklearn.model_selection import GridSearchCV
from sklearn.metrics import classification_report

grid = {"model__C": [0.01, 0.1, 1, 10]}
search = GridSearchCV(pipe, grid, cv=5)
search.fit(X_train, y_train)
print(search.best_params_)
print(round(search.best_score_, 3))

best = search.best_estimator_
pred = best.predict(X_test)
print(classification_report(y_test, pred))
```

```text
{'model__C': 0.1}
0.807
              precision    recall  f1-score   support

           0       0.87      0.90      0.88        29
           1       0.85      0.81      0.83        21

    accuracy                           0.86        50
   macro avg       0.86      0.85      0.86        50
weighted avg       0.86      0.86      0.86        50

```

- `model__C` means the parameter `C` of the step named `model`.
- The cross validation score is 0.807 and the test accuracy is 0.86. They are close, which is a good sign.
- Recall for passing students is 0.81: the model finds 17 of the 21 real passes.

A score of 0.86 is useful for a study advice tool, but the model is wrong for about 1 student in 7. Never present a prediction as a fact.

## Saving and loading a model

Training takes time, and an app should not retrain on every request. Save the trained pipeline to a file with `joblib` and load it later.

```python
import joblib

joblib.dump(best, "pass_model.joblib")

model = joblib.load("pass_model.joblib")
new = pd.DataFrame({
    "hours": [9, 2],
    "attendance": [85, 50],
    "quiz": [8, 4],
    "track": ["science", "social"],
})
print(model.predict(new))
print(model.predict_proba(new).round(2))
```

```text
[1 0]
[[0.25 0.75]
 [0.95 0.05]]
```

- `joblib.dump(object, filename)` writes the whole fitted pipeline, including the imputer, scaler, encoder and model.
- `joblib.load` brings it back. New data must have the same column names.
- `predict_proba` gives the chance of each class, class 0 first. The first student has a 0.75 chance of passing.

> Warning: Only load joblib files you created or fully trust. A loaded file can run code, so a file from a stranger can harm your computer. Also load it with the same scikit-learn version that saved it.

## Bias and fairness

A model learns from past data, so it copies the patterns in that data, including unfair ones. This is **bias**. Examples:

- If past data only has students from one type of school, the model may work badly for others.
- If a label came from human decisions (who was hired, who was given a loan), the model learns the humans' prejudice.
- A feature such as home address can act as a hidden stand in for ethnicity, religion or wealth.

**Fairness** means checking that the model works about equally well for different groups. A simple first check is to score each group separately.

```python
for track in ["science", "social"]:
    mask = X_test["track"] == track
    acc = (pred[mask] == y_test[mask]).mean()
    print(track, mask.sum(), round(acc, 3))
```

```text
science 22 0.864
social 28 0.857
```

Accuracy is almost the same for both tracks, so on this check the model is fair. Also compare recall per group. With only 22 and 28 students, these numbers are rough.

> Note: Fairness has no single formula. Ask who can be harmed by a wrong prediction, and involve the people affected.

## Privacy and responsible use

Student data is personal. Before using it:

- Collect only the columns you really need. Do not store names or ID numbers in the training table.
- Get permission, and tell people how their data is used.
- Keep files safe and never upload them to public places.
- Do not use a prediction alone to punish or reject a person. Use it as a signal for a human to look closer, for example to offer extra help.
- Be honest about limits: report the data size, the score, and the groups you tested.

## What to learn next

- Statistics and probability, to understand why models work.
- More models: gradient boosting, support vector machines and clustering.
- Deep learning with PyTorch or TensorFlow, for images, text and sound.
- Serving a model through a web API with FastAPI or Flask.
- SQL and data engineering, because most work is getting clean data.

## Common mistakes

- Transforming the data by hand and then forgetting the same step at prediction time. Put every step in the pipeline.
- Wrong grid name. `ValueError: Invalid parameter 'C' for estimator Pipeline` means you need `model__C`.
- New data with different column names. The error is `ValueError: columns are missing: {'quiz'}`. Give the same columns as in training.
- Saving only the model and not the preprocessing. Save the whole pipeline.

## Try it

Run the whole project. Then add a new column `sleep` with random hours between 4 and 9, add it to the `numbers` list, and run the pipeline again. Print the test accuracy and say whether it changed much. Then save the model as `pass_model2.joblib` and load it.

## Exercises

1. Replace `LogisticRegression` with `RandomForestClassifier(random_state=0)` in the pipeline and compare the cross validation scores.
2. Print the recall for each track separately using `recall_score` on the masked test rows.
3. Write five sentences for a short model card: what the model predicts, the data used, its score, its known limits and who must not rely on it alone.

## Quick check

- Why put the scaler inside a Pipeline? Answer: Each step is fitted only on training data, so no test information leaks, and prediction repeats the same steps.
- What does `model__C` mean in a grid? Answer: The parameter `C` of the pipeline step named `model`.
- Why check accuracy for each group? Answer: A model can look good overall but work badly for one group.

## Recap

- A Pipeline with a ColumnTransformer makes preparation, training and prediction one repeatable object.
- Tune pipeline settings with `GridSearchCV` using names such as `model__C`.
- `joblib.dump` and `joblib.load` save and restore a trained pipeline.
- Models copy bias from data, so test each group and think about who could be harmed.
- Protect personal data, state the limits, and keep a human in the decision.
