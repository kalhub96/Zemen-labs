---
title: Evaluating Models
minutes: 40
---
Training a model is easy. Knowing whether it is good is the hard part. This lesson teaches the standard scores for regression (MAE, MSE, RMSE, R squared) and for classification (accuracy, confusion matrix, precision, recall, F1), with tiny numbers you can check by hand. You will also see why accuracy alone can lie.

## Scoring a regression model

A regression model predicts numbers, so we measure how far the predictions are from the real values. Five students got these real marks, and the model predicted the marks below.

```python
import numpy as np

y_true = np.array([50, 60, 70, 80, 90])
y_pred = np.array([55, 58, 75, 70, 92])
print(y_true - y_pred)
```

```text
[-5  2 -5 10 -2]
```

These differences are the errors (residuals). A negative number means the model guessed too high. Now we summarise them in one number.

### MAE: mean absolute error

Ignore the sign (absolute value) and take the average. Errors are 5, 2, 5, 10, 2. Their sum is 24 and the average is 4.8.

```python
from sklearn.metrics import mean_absolute_error, mean_squared_error

print(mean_absolute_error(y_true, y_pred))
```

```text
4.8
```

Meaning: on average the model is wrong by 4.8 marks. It is in the same unit as the label, so it is easy to explain.

### MSE and RMSE

**Mean squared error (MSE)** squares each error, then averages. Squares are 25, 4, 25, 100, 4. The sum is 158 and the average is 31.6. Big errors count much more, because 10 squared is 100 but 5 squared is only 25.

**Root mean squared error (RMSE)** is the square root of MSE. It goes back to the label unit.

```python
mse = mean_squared_error(y_true, y_pred)
print(mse)
print(round(float(np.sqrt(mse)), 3))
```

```text
31.6
5.621
```

RMSE (5.62) is bigger than MAE (4.8) because of the one error of 10. When RMSE is much larger than MAE, a few large mistakes exist.

- Use MAE when you want a plain "typical error".
- Use RMSE or MSE when big mistakes are especially costly.
- Lower is better for all three. Zero is perfect.

### R squared

The scores above depend on the unit. An error of 4.8 is fine for marks out of 100 but huge for a price of 5 birr. **R squared** (R2) is unit free. It compares your model with the laziest model: one that always predicts the average.

The formula in words: R2 = 1 minus (your squared errors divided by the squared errors of always guessing the average).

The average mark is 70. Always guessing 70 gives squared errors 400, 100, 0, 100, 400, which sum to 1000. Our model's sum is 158. So R2 = 1 - 158 / 1000 = 0.842.

```python
from sklearn.metrics import r2_score

print(r2_score(y_true, y_pred))
print(r2_score(y_true, np.full(5, y_true.mean())))
```

```text
0.842
0.0
```

- 1.0 is a perfect model.
- 0.0 means no better than guessing the average.
- A negative value means worse than guessing the average.

> Tip: Report R2 together with MAE or RMSE. R2 says how good, MAE says how far off in real units.

## Scoring a classification model

For classification we count right and wrong answers. We use ten patients checked for a disease, where 1 means sick. Four are really sick and six are healthy.

### The confusion matrix

It is a small grid that counts every kind of answer.

```python
from sklearn.metrics import confusion_matrix

y_true = np.array([1, 1, 1, 1, 0, 0, 0, 0, 0, 0])
y_pred = np.array([1, 1, 1, 0, 1, 0, 0, 0, 0, 0])
print(confusion_matrix(y_true, y_pred))
```

```text
[[5 1]
 [1 3]]
```

Rows are the real class, columns are the predicted class, in the order 0 then 1. So the grid is:

- Top left, 5: real 0, predicted 0. **True negatives (TN)**. Healthy and called healthy.
- Top right, 1: real 0, predicted 1. **False positives (FP)**. Healthy but called sick. A false alarm.
- Bottom left, 1: real 1, predicted 0. **False negatives (FN)**. Sick but called healthy. A miss.
- Bottom right, 3: real 1, predicted 1. **True positives (TP)**. Sick and found.

The word positive means "the model said class 1". True or false says whether the model was right.

### Accuracy, precision, recall, F1

- **Accuracy** = (TP + TN) / all rows. The share of correct answers. Here (3 + 5) / 10 = 0.8.
- **Precision** = TP / (TP + FP). When the model says positive, how often is it right? Here 3 / 4 = 0.75.
- **Recall** = TP / (TP + FN). Of all real positives, how many did we find? Here 3 / 4 = 0.75.
- **F1** is a single score that combines precision and recall. It is high only when both are high. Here 0.75.

```python
from sklearn.metrics import (accuracy_score, precision_score,
                             recall_score, f1_score)

print(accuracy_score(y_true, y_pred))
print(precision_score(y_true, y_pred))
print(recall_score(y_true, y_pred))
print(f1_score(y_true, y_pred))
```

```text
0.8
0.75
0.75
0.75
```

You can print all of them for each class at once.

```python
from sklearn.metrics import classification_report

print(classification_report(y_true, y_pred))
```

```text
              precision    recall  f1-score   support

           0       0.83      0.83      0.83         6
           1       0.75      0.75      0.75         4

    accuracy                           0.80        10
   macro avg       0.79      0.79      0.79        10
weighted avg       0.80      0.80      0.80        10

```

`support` is how many real rows each class has. The report gives numbers for class 0 too, as if class 0 were the positive one.

## Why accuracy can lie

Imagine 100 students, of whom 5 will drop out. A lazy model that always says "will not drop out" is right 95 times.

```python
y_true = np.array([1] * 5 + [0] * 95)
y_pred = np.zeros(100, dtype=int)

print(accuracy_score(y_true, y_pred))
print(recall_score(y_true, y_pred))
print(confusion_matrix(y_true, y_pred))
```

```text
0.95
0.0
[[95  0]
 [ 5  0]]
```

Accuracy is 95 percent, which sounds excellent, yet the model finds no dropouts at all. Recall is 0. The model is useless for its purpose. This happens whenever classes are **imbalanced** (one class is much rarer). Fraud, disease and dropout are all like this.

Now a model that actually tries. It flags 10 students: 3 real dropouts and 7 who are not.

```python
y_pred = np.zeros(100, dtype=int)
y_pred[:3] = 1
y_pred[5:12] = 1
print(confusion_matrix(y_true, y_pred))
print(accuracy_score(y_true, y_pred))
print(precision_score(y_true, y_pred))
print(recall_score(y_true, y_pred))
print(round(f1_score(y_true, y_pred), 3))
```

```text
[[88  7]
 [ 2  3]]
0.91
0.3
0.6
0.4
```

Accuracy fell to 0.91, but this model is far more useful: it finds 60 percent of dropouts (recall 0.6). Its precision is low (0.3), because 7 of the 10 flags were false alarms.

## Choosing the right metric

Ask: which mistake costs more?

- Disease screening, fraud, dropout warning: a miss (FN) is costly. Aim for high **recall**. Accept some false alarms.
- Spam filter: a false positive (a real email in spam) is costly. Aim for high **precision**.
- When both matter, or classes are imbalanced, use **F1**.
- Balanced classes and equal costs: accuracy is fine.

There is a trade off. Lower the threshold for calling something positive (say, from 0.5 to 0.3) and recall goes up while precision goes down. Raise it and the opposite happens.

## Always evaluate on test data

Compute every score above on the **test set**, never on the training set. Compare with a simple baseline too. For regression the baseline is always predicting the average. For classification it is always predicting the most common class. If your model barely beats the baseline, it has learned little.

## Common mistakes

- Giving arguments in the wrong order. The convention is `metric(y_true, y_pred)`. For R2 the wrong order gives a different number silently.
- Reporting accuracy on imbalanced data and nothing else.
- Reading the confusion matrix with rows and columns swapped. In scikit-learn rows are the real class.
- `UndefinedMetricWarning: Precision is ill-defined` appears when the model never predicts class 1. Precision is 0 divided by 0. You may pass `zero_division=0`.

## Try it

Take the confusion matrix `[[88, 7], [2, 3]]` and compute precision, recall and F1 by hand with TP = 3, FP = 7, FN = 2. F1 is 2 times precision times recall, divided by their sum. Write the numbers on paper first, then check with the code above. You should get 0.3, 0.6 and 0.4.

## Exercises

1. For `y_true = [100, 200, 300]` and `y_pred = [110, 190, 330]` compute MAE by hand, then check with scikit-learn.
2. A spam filter has TP = 40, FP = 10, FN = 20, TN = 930. Compute accuracy, precision and recall by hand.
3. Build a lazy baseline for the spam numbers in exercise 2 (always predict not spam). What is its accuracy and its recall?

## Quick check

- What does a recall of 0.6 mean? Answer: The model finds 60 percent of the real positives.
- Why is accuracy misleading when 95 percent of rows are class 0? Answer: A model that always says 0 gets 95 percent while finding nothing.
- What does a negative R squared mean? Answer: The model is worse than always predicting the average.

## Recap

- For regression use MAE, RMSE and R squared, and read them with the label unit in mind.
- The confusion matrix counts TN, FP, FN and TP, with real classes as rows.
- Precision is about false alarms and recall is about misses. F1 combines them.
- Accuracy lies on imbalanced data, so check recall and precision too.
- Choose the metric by the cost of each kind of mistake, and always score on the test set.
