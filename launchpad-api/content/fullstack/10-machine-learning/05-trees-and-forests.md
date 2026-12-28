---
title: Decision Trees and Random Forests
minutes: 40
---
A decision tree predicts by asking a chain of yes or no questions, like a game of twenty questions. A random forest is many trees voting together. These models are popular because they need no scaling, handle curves, and you can read them. After this lesson you can train both, control the depth, and see which features matter.

## How a tree thinks

Imagine deciding if a student will pass. You might ask: "Did they study more than 6.5 hours?" If yes, predict pass. If no, ask: "Was attendance above 86?" and so on. Each question splits the students into two groups. At the end of a chain is a **leaf** with the final answer.

How does the tree choose its questions? It tries every feature and every cut point and picks the split that makes the two groups **purest**, meaning each group is mostly one class. A common measure of impurity is the **Gini impurity**. For a group with a share p of passes, it is 1 minus p squared minus (1 minus p) squared. Tiny examples:

- A group of 10 passes and 0 fails: p = 1, impurity = 1 - 1 - 0 = 0. Perfectly pure.
- A group of 5 and 5: p = 0.5, impurity = 1 - 0.25 - 0.25 = 0.5. As mixed as possible.

The tree picks the split that lowers impurity the most, then repeats inside each new group until it stops. This is called a **greedy** method: it picks the best split now, without planning ahead.

## Your first tree

Twenty students with hours, attendance and the result.

```python
import pandas as pd
from sklearn.tree import DecisionTreeClassifier, export_text

df = pd.DataFrame({
    "hours": [1,2,3,4,5,6,7,8,9,10,2,4,6,8,3,5,7,9,1,10],
    "attendance": [50,60,70,55,65,90,85,80,95,92,85,90,60,70,88,50,75,60,40,98],
    "passed": [0,0,0,0,0,1,1,1,1,1,0,1,0,1,1,0,1,1,0,1],
})
X = df[["hours", "attendance"]]
y = df["passed"]

tree = DecisionTreeClassifier(max_depth=2, random_state=0)
tree.fit(X, y)
print(export_text(tree, feature_names=list(X.columns)))
```

```text
|--- hours <= 6.50
|   |--- attendance <= 86.50
|   |   |--- class: 0
|   |--- attendance >  86.50
|   |   |--- class: 1
|--- hours >  6.50
|   |--- class: 1

```

`export_text` prints the tree as indented text. Read it from the top.

- Question 1: is `hours <= 6.5`? If no, the student is predicted to pass (class 1).
- If yes, question 2: is `attendance <= 86.5`? If yes, predict fail (class 0). If no, predict pass.

The cut points 6.5 and 86.5 are halfway between two neighbouring values in the data. Now predict.

```python
new = pd.DataFrame({"hours": [7, 2], "attendance": [80, 50]})
print(tree.predict(new))
```

```text
[1 0]
```

The first student has 7 hours, so the tree says pass. The second has 2 hours and attendance 50, so fail.

> Note: `random_state=0` matters even for one tree, because when two splits are equally good the tree breaks the tie randomly.

## Depth and overfitting

Left alone, a tree keeps splitting until every leaf is pure. It then memorises the training data, including random noise. This is **overfitting**: great on training data, worse on new data. You control it with settings called **hyperparameters** (settings you choose before training).

- `max_depth`: the maximum number of questions in a chain.
- `min_samples_split`: do not split a group smaller than this.
- `min_samples_leaf`: every leaf must keep at least this many rows.

To see this we need more rows and some noise. This code makes 200 invented students in a repeatable way. Some students with few hours still pass and some with many hours fail, as in real life.

```python
import numpy as np
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(0)
n = 200
hours = rng.uniform(0, 10, n).round(1)
att = rng.uniform(40, 100, n).round(0)
score = hours * 0.5 + att * 0.03 + rng.normal(0, 1.2, n)
big = pd.DataFrame({"hours": hours, "attendance": att,
                    "passed": (score > 4.2).astype(int)})
X = big[["hours", "attendance"]]
y = big["passed"]
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.3, random_state=0, stratify=y)
```

`rng.normal(0, 1.2, n)` adds random noise. Now try several depths.

```python
for d in [1, 2, 3, 5, None]:
    m = DecisionTreeClassifier(max_depth=d, random_state=0)
    m.fit(X_train, y_train)
    print(d, m.get_depth(), m.get_n_leaves(),
          round(m.score(X_train, y_train), 3),
          round(m.score(X_test, y_test), 3))
```

```text
1 1 2 0.807 0.65
2 2 4 0.836 0.683
3 3 8 0.871 0.717
5 5 17 0.9 0.717
None 11 37 0.993 0.7
```

The columns are: the setting, real depth, number of leaves, training accuracy, test accuracy. `None` means no limit.

- Training accuracy keeps rising with depth, up to 0.993 for a tree with 11 levels and 37 leaves.
- Test accuracy rises, then flattens at depth 3 and 5, then falls to 0.7 for the unlimited tree.
- The gap between 0.993 and 0.7 is the sign of overfitting. The deep tree learned noise.

> Note: Exact numbers may differ a little on other scikit-learn versions. The pattern will be the same.

Depth 3 is a good choice here. It is simple, and its test score is as good as any.

## Feature importance

A fitted tree can tell you how much each feature helped to reduce impurity. The values add up to 1.

```python
t3 = DecisionTreeClassifier(max_depth=3, random_state=0)
t3.fit(X_train, y_train)
print([round(float(v), 3) for v in t3.feature_importances_])
```

```text
[0.832, 0.168]
```

The order matches the columns: hours 0.832 and attendance 0.168. Hours did most of the work. That matches how we made the data: hours had weight 0.5 per hour and attendance 0.03 per point, so a hour is worth much more.

> Warning: Importance shows what the model used, not what causes the result. Features that are strongly related to each other can share the credit in odd ways.

## Trees for numbers

`DecisionTreeRegressor` predicts a number. Each leaf holds the average of the training labels that reached it.

```python
from sklearn.tree import DecisionTreeRegressor

hh = pd.DataFrame({"area": [40, 55, 70, 85, 100, 120, 140, 160],
                   "price": [1.8, 2.4, 3.1, 3.7, 4.5, 5.4, 6.1, 7.2]})
reg = DecisionTreeRegressor(max_depth=2, random_state=0)
reg.fit(hh[["area"]], hh["price"])
print(reg.predict(pd.DataFrame({"area": [45, 90, 150, 500]})).round(2))
```

```text
[2.1  3.4  6.65 6.65]
```

The tree has four leaves, so it can give only four different answers: 2.1, 3.4, 4.95 and 6.65. A 45 square metre house gets the average of the two smallest houses, 2.1. A 500 square metre house gets 6.65, the same as a 150 one. A tree can never predict outside the range it saw. A line could. That is one weakness of trees.

## Random forests

One tree is unstable: change a few rows and the tree can look very different. The fix is an **ensemble**, which means a team of models whose answers are combined. A **random forest** builds many trees and each tree is different in two ways.

- Each tree trains on a random sample of the rows (with repeats allowed).
- At each split a tree considers only a random part of the features.

For classification, the trees vote and the majority wins. Averaging many different trees cancels out their individual mistakes. This is the idea of the "wisdom of the crowd".

```python
from sklearn.ensemble import RandomForestClassifier

rf = RandomForestClassifier(n_estimators=100, random_state=0)
rf.fit(X_train, y_train)
print(round(rf.score(X_train, y_train), 3))
print(round(rf.score(X_test, y_test), 3))
print([round(float(v), 3) for v in rf.feature_importances_])
```

```text
0.993
0.717
[0.695, 0.305]
```

- `n_estimators=100` is the number of trees. More trees are usually better and slower. 100 is a good start.
- The forest scores 0.717 on the test set, as good as our best single tree, without us tuning the depth.
- It still reaches 0.993 on training data, so it also memorises. Limiting `max_depth` or setting `min_samples_leaf` helps.
- Importance is now averaged over 100 trees, so it is more stable.

A forest also gives probabilities: the share of trees that voted for each class.

```python
print(rf.predict_proba(pd.DataFrame({"hours": [7], "attendance": [80]})).round(2))
```

```text
[[0. 1.]]
```

All the trees said pass for 7 hours and 80 attendance.

Use a tree when you must explain the decision to people. Use a forest when you want strong accuracy with little tuning. Neither needs scaling.

## Common mistakes

- Leaving `max_depth` unlimited and trusting the training score. Always compare with a test score.
- Forgetting `random_state` and getting different trees on each run.
- Reading feature importance as cause and effect.
- Expecting a tree or forest to extrapolate. It cannot predict a price above the highest price it saw.
- Printing a depth 15 tree. It is unreadable. Keep trees you want to read at depth 3 or less.

## Try it

Run the 200 student example and change `max_depth=3` to `min_samples_leaf=10` with no depth limit. Print the training and test accuracy and compare. You should see a training score of about 0.84 and a test score of about 0.68. Then try `RandomForestClassifier(n_estimators=10, random_state=0)` and observe that the results move a little.

## Exercises

1. Compute by hand the Gini impurity of a group with 3 passes and 1 fail. (Hint: p is 0.75.)
2. Train a tree with `max_depth=1` on the 20 student data and print it with `export_text`. Which single question did it choose?
3. Train a `RandomForestRegressor(random_state=0)` on the house data and predict the price for an area of 500. Is the answer above the highest price in the data?

## Quick check

- What is a leaf? Answer: The end point of a tree that gives the final prediction.
- Why can an unlimited tree overfit? Answer: It keeps splitting until it memorises the training rows, including noise.
- How does a random forest reduce the errors of single trees? Answer: Many different trees vote or average, so their mistakes cancel out.

## Recap

- A tree asks a chain of yes or no questions and chooses the split that makes groups purest.
- Control overfitting with `max_depth`, `min_samples_split` and `min_samples_leaf`.
- `feature_importances_` shows which features the model used most.
- Trees predict averages in leaves for regression and cannot go outside the range they saw.
- A random forest is an ensemble of many different trees and is a strong default.
