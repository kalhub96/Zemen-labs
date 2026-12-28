---
title: Classification
minutes: 35
---
Classification predicts a category: pass or fail, spam or not spam. In this lesson you will train two classic classifiers, logistic regression and k nearest neighbours, read their probabilities, and understand what a decision boundary is. You will also learn why the name "logistic regression" is confusing.

## What classification is

The label is now a class, usually coded as numbers. For two classes (binary classification) we use 0 and 1. In the pass or fail case, 1 means pass.

A classifier answers two questions.

- `predict` gives the class: 0 or 1.
- `predict_proba` gives the probability of each class. A probability is a number from 0 to 1. A value of 0.8 means "80 percent sure".

Linear regression is a poor fit here because its line can go below 0 or above 1. We need something that stays between 0 and 1.

## Logistic regression

Despite the name, **logistic regression** is a classifier. It starts like linear regression: it makes a score from the features. Then it pushes the score through an S shaped curve (the sigmoid) that turns any number into a value between 0 and 1. Very low scores become near 0, very high scores near 1, and a score of 0 becomes exactly 0.5.

Here are ten students. Hours studied and whether they passed. Note that the student with 5 hours passed and the one with 6 hours failed. Real data is never perfectly tidy.

```python
import numpy as np
from sklearn.linear_model import LogisticRegression

hours = np.array([[1], [2], [3], [4], [5], [6], [7], [8], [9], [10]])
passed = np.array([0, 0, 0, 0, 1, 0, 1, 1, 1, 1])

lr = LogisticRegression()
lr.fit(hours, passed)

print(lr.predict([[2], [5], [9]]))
print(lr.predict_proba([[2], [5], [9]]).round(3))
print(lr.classes_)
```

```text
[0 0 1]
[[0.96  0.04 ]
 [0.611 0.389]
 [0.04  0.96 ]]
[0 1]
```

Line by line.

- `predict` says: 2 hours gives fail, 5 hours gives fail, 9 hours gives pass.
- `predict_proba` returns one row per student and one column per class. `classes_` shows the column order: first column is class 0 (fail), second is class 1 (pass).
- For 2 hours the chance of passing is 0.04 (4 percent). For 9 hours it is 0.96.
- For 5 hours the chance of passing is 0.389. That is below 0.5, so the prediction is fail, even though a student with 5 hours did pass in the data. The model follows the overall trend, not single rows.

The two probabilities in each row always add up to 1.

> Note: By default `predict` picks the class with the higher probability, which is the same as using a threshold of 0.5.

### The decision boundary

The **decision boundary** is the place where the model changes its mind. For one feature it is a single number: the hours at which the probability of passing crosses 0.5. Here is how to find it.

```python
coef = lr.coef_[0][0]
intercept = lr.intercept_[0]
print(round(float(coef), 3), round(float(intercept), 3))
print(round(float(-intercept / coef), 2))
```

```text
0.906 -4.983
5.5
```

The score is minus 4.983 plus 0.906 times hours. It is zero at hours = 4.983 divided by 0.906, which is 5.5. So the model says: below 5.5 hours predict fail, above 5.5 predict pass. With two features the boundary is a straight line on a plot, with three a flat plane. Logistic regression always draws a straight boundary.

You can move the boundary. If failing a student by mistake is costly, you might predict pass only when the probability is above 0.7. You do this yourself: `lr.predict_proba(X)[:, 1] > 0.7`.

## k nearest neighbours

**k nearest neighbours (KNN)** has a very simple idea: to classify a new item, look at the k most similar items in the training data and let them vote. "Similar" means close in distance, measured like a ruler on the feature values.

Spam example. Each email has two features: the number of links and the number of words in capital letters. Label 1 is spam.

```python
import pandas as pd
from sklearn.neighbors import KNeighborsClassifier

X = pd.DataFrame({
    "links": [0, 1, 5, 7, 0, 2, 8, 6, 1, 0, 9, 4],
    "caps":  [1, 0, 6, 8, 2, 1, 9, 7, 0, 1, 8, 5],
})
y = np.array([0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1])

knn = KNeighborsClassifier(n_neighbors=3)
knn.fit(X, y)

new = pd.DataFrame({"links": [6, 1], "caps": [5, 2]})
print(knn.predict(new))
print(knn.predict_proba(new))
```

```text
[1 0]
[[0. 1.]
 [1. 0.]]
```

The first new email (6 links, 5 capital words) is called spam. The second (1 link, 2 capitals) is not spam. The probabilities are 0 and 1 because all 3 neighbours agreed.

Look at the neighbours of the first email.

```python
distances, indexes = knn.kneighbors(new.iloc[[0]])
print(distances.round(2))
print(indexes)
```

```text
[[1.41 2.   2.  ]]
[[ 2 11  7]]
```

The closest rows are 2, 11 and 7 (all spam), at distances 1.41, 2 and 2. Distance is the straight line distance: for row 2 (5 links, 6 caps) it is the square root of (6 minus 5) squared plus (5 minus 6) squared, which is the square root of 2, about 1.41.

### Choosing k

- Small k (like 1) follows every detail, including noise. The boundary is jagged.
- Large k smooths things out but may ignore small groups.
- Use an odd k for two classes, so votes cannot tie.
- A common start is k = 5. In lesson 7 you will tune it.

### KNN needs scaling

Distance treats every feature the same. If one feature is "email size in bytes" (thousands) and another is "links" (0 to 9), the size completely dominates the distance and the links are ignored.

```python
big = pd.DataFrame({"links": [0, 1, 5, 7],
                    "size": [1000, 2000, 50000, 80000]})
print(big.std().round(1).tolist())
```

```text
[3.3, 38655.5]
```

The spread of size is over ten thousand times the spread of links. Scale with `StandardScaler` before using KNN. Logistic regression also benefits from scaling.

> Tip: KNN does no real learning in `fit`. It just stores the data. All the work happens at `predict`, so it gets slow on very large data.

## Comparing on a test set

```python
from sklearn.model_selection import train_test_split

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.25, random_state=1, stratify=y
)
for k in [1, 3, 5]:
    model = KNeighborsClassifier(n_neighbors=k).fit(X_train, y_train)
    print(k, model.score(X_test, y_test))

log = LogisticRegression().fit(X_train, y_train)
print(log.score(X_test, y_test))
print(log.predict_proba(new).round(3))
```

```text
1 1.0
3 1.0
5 1.0
1.0
[[0.168 0.832]
 [0.952 0.048]]
```

For classifiers, `score` returns **accuracy**: the share of test rows predicted correctly. 1.0 means all 3 test emails were right. This dataset is so clean that every model wins, and with only 3 test rows the number is not trustworthy. Logistic regression gives the first new email an 83 percent chance of spam and the second only 5 percent.

## More than two classes

Both models handle several classes, such as grades A, B and C, with no code change. `predict_proba` then has one column per class, and each row still sums to 1.

## Common mistakes

- Reading `predict_proba` columns in the wrong order. Always check `model.classes_`.
- Using KNN on unscaled features. Symptom: adding a useful feature changes nothing.
- Choosing k larger than the number of training rows: `ValueError: Expected n_neighbors <= n_samples_fit`. Fix: use a smaller k.
- Using a classifier on a number label such as a price. Each distinct price becomes its own class. Use a regressor instead.

## Try it

Using the hours and passed data, find the probability of passing for 4, 5, 6 and 7 hours with `predict_proba`. You should see the second column rise steadily from about 0.2 to about 0.8. Then change the labels so that everyone with 4 hours or more passes, refit, and check that the boundary moved to a smaller number of hours.

## Exercises

1. Fit `KNeighborsClassifier(n_neighbors=1)` on the hours and passed data and predict for 5 and 6 hours. Explain why the answers can look odd.
2. Print only the probability of spam (second column) for the two new emails using logistic regression, as a list.
3. Add a third feature `exclamation_marks` to the spam data (invent values), scale all features with `StandardScaler` fitted on the training part, and compare the test accuracy of KNN with and without scaling.

## Quick check

- What does `predict_proba` return? Answer: For each row, one probability per class, adding up to 1.
- What is a decision boundary? Answer: The place in feature space where the predicted class changes.
- Why must features be scaled for KNN? Answer: Because it uses distances, so a feature with big numbers would dominate.

## Recap

- Classification predicts categories. `predict` gives the class and `predict_proba` gives the probabilities.
- Logistic regression turns a linear score into a probability and draws a straight decision boundary.
- KNN lets the k closest training rows vote and needs scaled features.
- Small k is jagged, large k is smooth. Odd k avoids ties for two classes.
- For classifiers `score` is accuracy, which we examine more closely in lesson 6.
