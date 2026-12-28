---
title: Overfitting and Tuning
minutes: 45
---
A model that scores 100 percent on the data it studied can still fail badly on new data. This is called overfitting, and it is the most common problem in machine learning. In this lesson you will learn to spot overfitting and underfitting, use a validation set and cross validation, understand regularization in plain words, and tune settings with `GridSearchCV`.

## A dataset to experiment on

We invent 120 students. Each has weekly study hours, attendance percent and a label: 1 for pass and 0 for fail. We add random noise on purpose, because real data is never perfectly tidy.

```python
import numpy as np
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
n = 120
hours = rng.uniform(0, 12, n)
attend = rng.uniform(40, 100, n)
score = 4 * hours + 0.3 * attend + rng.normal(0, 8, n)
y = (score > 40).astype(int)
X = np.column_stack([hours, attend])

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=1)
print(X.shape)
print(len(X_train), len(X_test))
```

```text
(120, 2)
90 30
```

- `column_stack` joins the two columns into a table of 120 rows and 2 columns.
- `train_test_split` keeps 25 percent (30 rows) hidden for the final test.

## Underfitting and overfitting

Every model has settings that control how complex it is. A decision tree has `max_depth`, the number of questions it may ask in a row. Watch what happens to the scores as the tree grows.

```python
from sklearn.tree import DecisionTreeClassifier

for depth in [1, 2, 3, 5, None]:
    tree = DecisionTreeClassifier(max_depth=depth, random_state=0)
    tree.fit(X_train, y_train)
    print(depth,
          round(tree.score(X_train, y_train), 3),
          round(tree.score(X_test, y_test), 3))
```

```text
1 0.878 0.8
2 0.878 0.8
3 0.933 0.7
5 0.978 0.7
None 1.0 0.667
```

Each line shows the depth, the training score and the test score. `None` means no limit.

- The training score keeps rising until it reaches 1.0, a perfect score.
- The test score goes the other way: from 0.8 down to 0.667.

This gap is **overfitting**. The deep tree memorised the training students, including their random noise, instead of learning the real pattern. Memorising is like a student who learns last year's answers by heart and then fails a new exam.

The opposite problem is **underfitting**: the model is too simple to catch the pattern, so it scores badly on both sets.

- Underfitting: both scores low. Use a more complex model or better features.
- Good fit: high training score, test score close to it.
- Overfitting: very high training score, much lower test score. Use a simpler model, more data or regularization.

> Tip: Always compare the training score with the test score. The gap tells you what is wrong.

## Bias and variance in plain words

Two words explain these problems.

- **Bias** is error from a model that is too simple and so makes wrong assumptions. High bias means underfitting.
- **Variance** is error from a model that is too sensitive to the exact training data. High variance means overfitting. If you changed a few training rows, the model would change a lot.

A more complex model lowers bias but raises variance, and a simpler one does the opposite. This is the **bias and variance trade off**. We look for the middle, where the error on new data is smallest.

## The validation set

There is a trap in the loop above. If we try five depths and pick the one with the best test score, we used the test set to make a choice. The test score is now slightly optimistic, because the model was chosen for it. The test set should be used once, at the very end.

The fix is a third part called the **validation set**. We split the data like this:

- Training set: the model learns from it.
- Validation set: we compare settings on it and choose the best.
- Test set: used once, at the end, to report the final honest score.

A single validation set has a weakness. With only 90 training rows, a small validation set gives a noisy score that depends on luck. Cross validation solves this.

## Cross validation

In **k fold cross validation** we cut the training data into k equal parts called folds. We train k times. Each time one fold is the validation set and the other folds are the training data. Then we average the k scores.

Every row is used for validation exactly once.

```python
from sklearn.model_selection import cross_val_score

tree = DecisionTreeClassifier(max_depth=3, random_state=0)
scores = cross_val_score(tree, X_train, y_train, cv=5)
print(scores.round(3))
print(round(scores.mean(), 3))
print(round(scores.std(), 3))
```

```text
[0.889 0.833 0.889 0.833 0.889]
0.867
0.027
```

- `cross_val_score(model, X, y, cv=5)` does all five rounds and returns five scores.
- It trains the model for you, so do not call `fit` first.
- The mean (0.867) is the score to trust. The standard deviation (0.027) tells you how much it moves between folds.
- For classification the score is accuracy by default. Add `scoring="f1"` or `scoring="recall"` to change it. For regression the default is R squared.

Now use it to compare depths fairly. Only the training data is used here, so the test set stays untouched.

```python
for depth in [1, 2, 3, 5, None]:
    tree = DecisionTreeClassifier(max_depth=depth, random_state=0)
    s = cross_val_score(tree, X_train, y_train, cv=5)
    print(depth, round(s.mean(), 3))
```

```text
1 0.878
2 0.878
3 0.867
5 0.833
None 0.833
```

The validation scores agree with the test scores: shallow trees are better. Cross validation found the problem without touching the test set.

## Regularization

**Regularization** means adding a penalty for complexity, so the model prefers simple answers unless the data strongly asks for something complex.

Think of a coach who says: "Extreme moves cost you points." The model then keeps its numbers small and calm. In linear and logistic models the penalty is on the size of the coefficients (the numbers that multiply each feature).

In scikit-learn logistic regression the strength is set by `C`. It works backwards: a **small C means strong regularization** and a large C means weak regularization.

```python
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline

for C in [0.001, 1, 100]:
    model = make_pipeline(StandardScaler(), LogisticRegression(C=C))
    model.fit(X_train, y_train)
    print(C, model[-1].coef_.round(3), round(model.score(X_test, y_test), 3))
```

```text
0.001 [[0.029 0.005]] 0.6
1 [[2.23  0.922]] 0.9
100 [[3.026 1.354]] 0.867
```

- `StandardScaler` puts both features on the same scale, which regularization needs to be fair.
- `model[-1]` is the last step of the pipeline, the logistic regression.
- With `C=0.001` the coefficients are squashed close to zero. The model has almost no opinion and underfits: 0.6 on the test set.
- With `C=1` the model is balanced and scores 0.9.
- With `C=100` the penalty is tiny and the coefficients are larger. The test score drops to 0.867.

Regression has `Ridge` and `Lasso`, linear regression with a penalty set by `alpha`. A larger alpha means stronger regularization.

## Tuning with GridSearchCV

Settings such as `max_depth` and `C` are **hyperparameters**. The model does not learn them. You choose them before training. Parameters, such as coefficients, are learned from data.

`GridSearchCV` tries every combination from a grid you give, scores each with cross validation and keeps the best.

```python
from sklearn.model_selection import GridSearchCV

grid = {"max_depth": [1, 2, 3, 5, 10],
        "min_samples_leaf": [1, 5, 10]}
search = GridSearchCV(DecisionTreeClassifier(random_state=0),
                      grid, cv=5)
search.fit(X_train, y_train)
print(search.best_params_)
print(round(search.best_score_, 3))
print(round(search.score(X_test, y_test), 3))
```

```text
{'max_depth': 3, 'min_samples_leaf': 5}
0.878
0.833
```

- The grid is a dictionary. Each key is a setting name and each value is a list to try.
- 5 depths times 3 leaf sizes is 15 combinations. With 5 folds, that is 75 trainings.
- `best_params_` holds the winning settings and `best_score_` its cross validation score.
- After searching, `GridSearchCV` retrains the best model on all the training data. `search.score` and `search.predict` use that model.
- `min_samples_leaf` is the least number of rows a leaf may hold. Bigger values stop the tree from making tiny, noisy leaves.

The final test score, 0.833, was computed once and was not used to choose anything. It is an honest estimate.

## Common mistakes

- Choosing settings by the test score. The final score becomes too optimistic. Choose with cross validation and keep the test set for the end.
- Wrong grid names. The error `ValueError: Invalid parameter 'depth' for estimator DecisionTreeClassifier` means the key must be exactly `max_depth`. In a pipeline, use the step name and two underscores, such as `logisticregression__C`.
- Scaling all the data before splitting. Information leaks from the test rows. Put the scaler inside a pipeline and cross validate the pipeline.

## Try it

Run the same kind of loop with `KNeighborsClassifier(n_neighbors=k)` for k equal to 1, 5 and 25. Print the training and test score for each. With k equal to 1 the training score is 1.0 but the test score is only about 0.63, which is overfitting. A bigger k is a simpler model, so the training score falls.

## Exercises

1. Run `cross_val_score` on a depth 2 tree with `cv=10`. Print the mean and compare it with the `cv=5` result.
2. Use `GridSearchCV` with `LogisticRegression` inside a pipeline and the grid `{"logisticregression__C": [0.01, 0.1, 1, 10]}`. Print the best C.
3. Explain in two sentences why the test set must be kept out of tuning.

## Quick check

- What is overfitting? Answer: The model scores very well on training data but much worse on new data, because it memorised noise.
- Why use cross validation instead of one validation set? Answer: It averages several validation scores, so the estimate is steadier and every row is used for validation once.
- In logistic regression, does a small `C` mean strong or weak regularization? Answer: Strong.

## Recap

- Overfitting means a big gap between training and test scores. Underfitting means both scores are low.
- High bias is too simple and high variance is too sensitive. Tune the complexity to balance them.
- Use training, validation and test sets. Use the test set only once at the end.
- `cross_val_score` gives a steady estimate by averaging k folds.
- Regularization penalises complexity. `GridSearchCV` tries every setting combination with cross validation.
