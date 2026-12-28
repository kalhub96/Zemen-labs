---
title: Preparing Data for ML
minutes: 35
---
A model is only as good as the data you give it. In this lesson you will learn how to arrange data into features and labels, split it fairly into training and test sets, scale numbers, turn categories into numbers, fill missing values, and avoid data leakage, which is the most common silent mistake in ML.

## Features and labels

A dataset is a table. Each row is one example, such as one student. Each column is one fact.

- **Features** are the columns the model uses as input. Conventionally the feature table is called `X` (capital, because it is a table).
- The **label** (or target) is the column we want to predict. It is called `y` (small, because it is one column).

Here is a small dataset of ten students. `passed` is 1 for pass and 0 for fail.

```python
import pandas as pd

df = pd.DataFrame({
    "hours": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    "attendance": [60, 55, 70, 80, 75, 85, 90, 88, 95, 92],
    "passed": [0, 0, 0, 1, 0, 1, 1, 1, 1, 1],
})
X = df[["hours", "attendance"]]
y = df["passed"]
print(df.head(3))
print(X.shape, y.shape)
```

```text
   hours  attendance  passed
0      1          60       0
1      2          55       0
2      3          70       0
(10, 2) (10,)
```

`df[["hours", "attendance"]]` with double brackets gives a table, so `X` has 10 rows and 2 columns. `df["passed"]` with single brackets gives one column, so `y` has 10 values. The shape `(10, 2)` means 10 rows and 2 columns.

> Tip: The rule is simple. `X` is always two dimensional. `y` is one dimensional.

## Train and test split

If you test a model on the same rows it learned from, the score tells you nothing. It is like giving students the exam questions before the exam. We must hide some rows. The part we learn from is the **training set**. The hidden part is the **test set**.

```python
from sklearn.model_selection import train_test_split

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, random_state=42
)
print(len(X_train), len(X_test))
print(X_test)
print(y_test.tolist())
```

```text
7 3
   hours  attendance
8      9          95
1      2          55
5      6          85
[1, 0, 1]
```

- `test_size=0.3` puts 30 percent of rows (3 of 10) in the test set. Common choices are 0.2 to 0.3.
- The function shuffles the rows before splitting. Without shuffling, the test set would be only the last rows, which may be different from the rest.
- `random_state=42` fixes the shuffle, so you get the same split every time. The number itself does not matter. Without it, results change on every run.
- The function returns four things in this exact order: train features, test features, train labels, test labels.

### Stratified split

With few rows or an uneven label, a random split can put almost all passes in one part. `stratify=y` keeps the same share of each label in both parts.

```python
Xs, Xt, ys, yt = train_test_split(
    X, y, test_size=0.3, random_state=42, stratify=y
)
print(yt.tolist())
```

```text
[0, 1, 1]
```

The whole data has 6 passes and 4 fails (60 percent passes). The test set of 3 now has about the same mix, which is fair.

## Scaling numbers

Features can have very different sizes. Hours go from 1 to 10 but a house area goes from 50 to 300. Some models, such as k nearest neighbours and logistic regression, are affected when one feature is much bigger than another. **Scaling** puts features on similar ranges.

### StandardScaler

It subtracts the mean and divides by the standard deviation (a measure of spread). The result has mean 0 and spread 1.

```python
import numpy as np
from sklearn.preprocessing import StandardScaler

a = np.array([[1.0], [2.0], [3.0], [4.0], [5.0]])
sc = StandardScaler()
print(sc.fit_transform(a).round(3).ravel())
print(sc.mean_, sc.scale_)
```

```text
[-1.414 -0.707  0.     0.707  1.414]
[3.] [1.41421356]
```

The mean of 1 to 5 is 3. The value 3 becomes 0. Values below the mean become negative. `scale_` is the spread, here about 1.414.

### MinMaxScaler

It squeezes values into the range 0 to 1.

```python
from sklearn.preprocessing import MinMaxScaler

mm = MinMaxScaler()
print(mm.fit_transform(np.array([[10], [20], [30], [50]])).ravel())
```

```text
[0.   0.25 0.5  1.  ]
```

The smallest value 10 becomes 0 and the largest 50 becomes 1. The value 20 is a quarter of the way, so 0.25.

> Note: Decision trees (lesson 5) do not need scaling. Linear and distance based models do.

## Encoding categories

Models need numbers, not words. A column like `subcity` with values `Bole` and `Kirkos` must be converted. The standard method is **one hot encoding**: one new column per category, with 1 where the row has that category.

```python
from sklearn.preprocessing import OneHotEncoder

h = pd.DataFrame({"area": [50, 80, 120],
                  "subcity": ["Bole", "Kirkos", "Bole"]})
enc = OneHotEncoder(sparse_output=False)
print(enc.fit_transform(h[["subcity"]]))
print(enc.get_feature_names_out())
```

```text
[[1. 0.]
 [0. 1.]
 [1. 0.]]
['subcity_Bole' 'subcity_Kirkos']
```

Column one means "is Bole" and column two means "is Kirkos". Row 0 is Bole, so it is `[1, 0]`.

Why not just write Bole as 1 and Kirkos as 2? Because the model would think Kirkos is "bigger" than Bole and that Bole is closer to Kirkos than to a third subcity numbered 3. That is false. One hot columns avoid this.

pandas has a shortcut for quick work.

```python
print(pd.get_dummies(h, columns=["subcity"]))
```

```text
   area  subcity_Bole  subcity_Kirkos
0    50          True           False
1    80         False            True
2   120          True           False
```

> Tip: In real projects prefer `OneHotEncoder`, because it remembers the categories and can encode new data in the same way. Add `handle_unknown="ignore"` so a new subcity in future data does not crash the program.

If a category has a natural order (small, medium, large), you may map it to 0, 1, 2 yourself. That is called ordinal encoding.

## Missing values

Real data has holes. In pandas a hole is `NaN`. Most models refuse NaN.

```python
m = pd.DataFrame({"hours": [2, np.nan, 6, 4],
                  "att": [70, 80, np.nan, 90]})
print(m.isna().sum())
```

```text
hours    1
att      1
dtype: int64
```

`isna()` marks each hole and `sum()` counts them per column. You have two main choices.

- **Drop** rows or columns with `m.dropna()`. Simple, but you lose data.
- **Impute**, which means fill with a sensible value. Common choices are the mean, the median (the middle value, better when there are extreme values), or the most frequent value for categories.

```python
from sklearn.impute import SimpleImputer

imp = SimpleImputer(strategy="mean")
print(imp.fit_transform(m))
```

```text
[[ 2. 70.]
 [ 4. 80.]
 [ 6. 80.]
 [ 4. 90.]]
```

The mean of hours (2, 6, 4) is 4, so the hole in hours became 4. The mean of att (70, 80, 90) is 80, so that hole became 80.

## The fit and transform rule

Scalers, encoders and imputers all have two steps.

- `fit` learns numbers from data (the mean, the categories).
- `transform` applies them.
- `fit_transform` does both in one call.

The golden rule: **fit only on the training set, then transform both training and test.**

```python
sc = StandardScaler()
X_train_s = sc.fit_transform(X_train)
X_test_s = sc.transform(X_test)
```

This is correct. The test rows are scaled with the training mean, as new data in real life would be.

## Data leakage

**Data leakage** means information from outside the training data sneaks into training, so your test score looks great but the model fails in real life. Two common forms.

- Fitting a scaler or imputer on all the data before splitting. The mean then contains test rows. Fix: split first, then fit on training only (or use a Pipeline, lesson 8).
- A feature that gives away the answer. Example: predicting whether a student passes using a column `final_mark`, or predicting loan default using `days_overdue`. The model looks perfect, but at prediction time you will not have that column yet.

> Warning: If your first model scores almost perfect, be suspicious. Look for leakage before you celebrate.

Ask for every feature: "Will I know this value at the moment I need the prediction?" If not, remove it.

## Common mistakes

- Calling `fit_transform` on the test set. This refits the scaler on test data. Use `transform` only.
- Splitting after scaling. Always split first.
- Forgetting `random_state`, then being unable to repeat a result. Set it every time.
- Passing a column with text to a model. The error looks like `ValueError: could not convert string to float: 'Bole'`. Fix: encode it first.

## Try it

Make a DataFrame of 8 houses with columns `area`, `rooms`, `subcity` and `price`. Use `price` as `y`. Split with `test_size=0.25` and `random_state=1`. Check that the test set has 2 rows with `print(len(X_test))`. Then one hot encode `subcity` and print the new column names.

## Exercises

1. Make `X` and `y` from a DataFrame of your own marks data and print their shapes.
2. Scale the list `[[2], [4], [6], [8]]` with MinMaxScaler and write the expected result by hand before you run it.
3. Create a column with a missing value, fill it with the median using `SimpleImputer(strategy="median")`, and explain why the median can be better than the mean when one value is huge.

## Quick check

- Why do we keep a test set? Answer: To measure how the model does on data it has never seen.
- Which methods do you call on the test set when scaling? Answer: Only `transform`, never `fit`.
- Why is encoding Bole as 1 and Kirkos as 2 a bad idea? Answer: It invents an order and distances that do not exist.

## Recap

- `X` is a two dimensional table of features and `y` is the label column.
- Use `train_test_split` with `random_state`, and `stratify` for uneven labels.
- Scale with StandardScaler or MinMaxScaler when the model needs it.
- One hot encode categories and impute missing values.
- Fit on training data only to avoid leakage, and remove features you would not have at prediction time.
