---
title: Linear Regression
minutes: 35
---
Linear regression is the simplest and most useful way to predict a number. It draws the straight line that best fits your data and uses the line to predict. After this lesson you will understand how the line is chosen, you will fit it in scikit-learn, and you will read what its numbers mean.

## The idea: a line through points

Eight students recorded their study hours and their marks.

```python
import numpy as np

hours = np.array([[1], [2], [3], [4], [5], [6], [7], [8]])
marks = np.array([42, 48, 55, 61, 64, 72, 78, 83])
```

More hours means a higher mark. The points go up and to the right. If we draw one straight line through them, we can read a predicted mark for any hours.

A straight line has this equation:

```text
mark = intercept + slope * hours
```

- The **slope** (also called the coefficient) says how much the mark goes up for one more hour.
- The **intercept** is where the line starts: the predicted mark at 0 hours.

For several features the idea is the same: a number added for each feature, called its coefficient, times the feature value, plus the intercept.

## How the best line is chosen

Many lines are possible. Which is best? For every student we measure the **residual**: the real mark minus the predicted mark. A line with small residuals fits well.

Residuals can be positive or negative and cancel out, so we square each one, then add them. This total is the **sum of squared errors**. Linear regression picks the line with the smallest sum of squared errors. This method is called **least squares**.

A tiny numeric example. A student really got 60 and the line says 58. The residual is 2 and its square is 4. Another got 50 and the line says 53. The residual is minus 3 and its square is 9. Total so far: 13. Squaring also punishes big mistakes more than small ones.

You do not compute this by hand. scikit-learn does it in one call.

## Fit and predict in scikit-learn

```python
from sklearn.linear_model import LinearRegression

model = LinearRegression()
model.fit(hours, marks)

print(model.coef_[0])
print(model.intercept_)
print(model.predict([[5]]))
```

```text
5.845238095238098
36.57142857142856
[65.79761905]
```

Line by line.

- `LinearRegression()` makes an empty model. It has no settings you must choose.
- `fit(hours, marks)` finds the best slope and intercept.
- `coef_` is a list with one slope per feature. We have one feature, so `coef_[0]` is the slope: about 5.85. Each extra hour adds about 5.85 marks.
- `intercept_` is about 36.57: the predicted mark for 0 hours.
- `predict([[5]])` gives 36.57 + 5.85 * 5, which is about 65.8. Note the double brackets: one row with one feature. The result is an array, because `predict` can take many rows.

Predict for several students at once:

```python
print(model.predict([[0], [9]]))
```

```text
[36.57142857 89.17857143]
```

The names end with an underscore (`coef_`, `intercept_`) in scikit-learn when they are learned during `fit`. They do not exist before `fit`.

## Looking at the errors

Let us see the residuals for the training students.

```python
residuals = marks - model.predict(hours)
print(residuals.round(2))
print(round((residuals ** 2).sum(), 3))
```

```text
[-0.42 -0.26  0.89  1.05 -1.8   0.36  0.51 -0.33]
5.869
```

All residuals are within 2 marks. The sum of squared errors is 5.869. Any other straight line would give a bigger sum. That is what "best fit" means.

The model also has a `score` method. For regression it returns **R squared**, a number up to 1 that says how much of the ups and downs in the marks the line explains.

```python
print(model.score(hours, marks))
```

```text
0.9959267475533633
```

A value near 1 is a very close fit. A value near 0 means the line is no better than always guessing the average mark. We study R squared properly in lesson 6.

> Note: This score is on the training data. It tells you how well the line fits the past, not how well it will predict new students.

## More than one feature

Real prices depend on several things. Here are eight houses. Price is in millions of birr.

```python
import pandas as pd

df = pd.DataFrame({
    "area": [40, 55, 70, 85, 100, 120, 140, 160],
    "rooms": [1, 2, 2, 3, 3, 4, 4, 5],
    "price": [1.8, 2.4, 3.1, 3.7, 4.5, 5.4, 6.1, 7.2],
})
X = df[["area", "rooms"]]
y = df["price"]

house = LinearRegression().fit(X, y)
for name, c in zip(X.columns, house.coef_):
    print(name, round(float(c), 4))
print(round(float(house.intercept_), 4))
```

```text
area 0.0439
rooms 0.0295
-0.0346
```

`coef_` now has two numbers, in the same order as the columns of `X`. Read them in words: each extra square metre adds about 0.044 million birr (44 thousand), and each extra room adds about 0.03 million, when the other feature stays the same. The phrase "when the other stays the same" matters, because area and rooms move together in this data.

Predict the price of a 90 square metre house with 3 rooms:

```python
new_house = pd.DataFrame({"area": [90], "rooms": [3]})
print(house.predict(new_house).round(3))
```

```text
[4.001]
```

About 4.0 million birr. Passing a DataFrame with the same column names as in training avoids mixing up the order.

> Tip: Coefficients are easier to compare when features are scaled to the same range (lesson 2). Otherwise a feature in big units (square metres) looks small only because of its units.

## Testing on unseen data

The honest way to check a model is to hold out some rows.

```python
from sklearn.model_selection import train_test_split

X_train, X_test, y_train, y_test = train_test_split(
    hours, marks, test_size=0.25, random_state=0
)
m2 = LinearRegression().fit(X_train, y_train)
print(X_test.ravel(), y_test)
print(m2.predict(X_test).round(1))
print(round(m2.score(X_test, y_test), 3))
```

```text
[7 3] [78 55]
[77.2 53.9]
0.993
```

The model learned from 6 students and was tested on 2 it never saw. Real marks were 78 and 55 and predictions were 77.2 and 53.9. Very close. This data is almost perfectly straight, so the result is easy.

## When a straight line is not enough

Linear regression assumes the relationship is roughly a straight line. Watch out for these cases.

- The points curve (for example, extra hours help less and less). A line will miss. Later models, such as trees, can follow curves.
- **Outliers**: one student with 8 hours who scored 10. Squared errors make the line bend toward that point.
- **Extrapolation**: predicting far outside the data. The line says 20 hours gives 153 marks, which is impossible when marks stop at 100. A model only knows the range it saw.
- Strongly related features (area and rooms) can make coefficients unstable. Do not over read them.

> Warning: A coefficient shows a link in the data, not a cause. More rooms does not by itself raise a price.

## Common mistakes

- Passing a one dimensional list: `ValueError: Expected 2D array, got 1D array instead`. Fix: `hours.reshape(-1, 1)` or `[[5]]`.
- Calling `predict` before `fit`: `NotFittedError: This LinearRegression instance is not fitted yet`. Fix: call `fit` first.
- Giving `predict` columns in a different order than training. The numbers go to the wrong features and the answer is silently wrong. Use DataFrames with the same column names.
- Trusting a high training score. Always check on a test set.

## Try it

Create your own data: 8 pairs of hours and marks you invent. Fit a `LinearRegression`, print the slope and the intercept, and predict the mark for 6.5 hours. You should see a slope that is positive if your marks rise with hours. Then change the last mark to 5 (a student who studied a lot but failed), fit again, and watch the slope become smaller. That is the effect of an outlier.

## Exercises

1. Using the marks data, print the predicted marks for 2, 4 and 6 hours in one `predict` call.
2. Add a third feature `bathrooms` to the house data (invent eight values) and print the three coefficients with their names.
3. Split the house data with `test_size=0.25` and `random_state=3`, fit on the training part and print the score on the test part. Explain why it can differ from the training score.

## Quick check

- What does the slope mean? Answer: How much the predicted value changes when the feature goes up by one.
- What does least squares minimise? Answer: The sum of the squared residuals (real minus predicted).
- Why does `predict` need double brackets for one student? Answer: It expects a table with rows and columns, so one row with one feature is `[[5]]`.

## Recap

- Linear regression fits a straight line: prediction is intercept plus slope times feature.
- The best line has the smallest sum of squared residuals.
- Use `fit`, then `predict`, and read `coef_` and `intercept_`.
- With many features there is one coefficient per feature, in the column order.
- Check on unseen data, and beware of outliers and predicting outside the data range.
