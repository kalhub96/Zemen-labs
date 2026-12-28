---
title: What Machine Learning Is
minutes: 25
---
Machine learning (ML) is a way to build programs that learn rules from examples instead of having a person write every rule. It matters because many problems, such as spotting spam or predicting a house price, have too many rules to write by hand. After this lesson you will know the main kinds of ML, the steps of an ML project, and you will have trained your first model in five lines.

## Rules versus learning

In normal programming you write the rules. You give the program an input and the rules, and it gives an answer.

Suppose a teacher says a student's mark is 40 plus 5 for every hour studied. A normal program is easy.

```python
def rule(hours):
    return 40 + 5 * hours

print(rule(4))
```

```text
60
```

The function `rule` is the rule. We wrote it ourselves. Now think about spam email. Nobody can write down every rule for spam. Spammers change their words every week.

In machine learning the flow is turned around. You give the computer many examples with the correct answers. The computer finds the rules by itself. Those rules are called a **model**.

- Normal programming: data plus rules gives answers.
- Machine learning: data plus answers gives rules.

> Note: A model is just a saved set of numbers and a method to use them. It is not a brain and it does not think.

## AI, ML and deep learning

These three words are often mixed up. They are circles inside each other.

- **Artificial intelligence (AI)** is the big idea: any program that does something we think needs intelligence. A chess program with hand written rules is AI.
- **Machine learning** is the part of AI where the program learns from data.
- **Deep learning** is the part of ML that uses neural networks with many layers. It is behind face recognition, voice assistants and chat models.

This course covers classic ML with scikit-learn. These methods work well on small tables of data and they are easy to understand. You must know them before deep learning.

## The three kinds of learning

### Supervised learning

You have examples with the correct answer. The answer is called the **label** or **target**. The model learns to predict the label for new data. This is the most common kind, and most of this course uses it.

There are two types.

- **Regression** predicts a number. Example: the price of a house in birr, or a student's mark.
- **Classification** predicts a category. Example: spam or not spam, pass or fail.

### Unsupervised learning

You have data but no answers. The model looks for structure by itself. The most common task is **clustering**: grouping similar items together. A shop might cluster customers into groups by what they buy.

Here is a tiny example. We give the model six numbers and ask for two groups.

```python
import numpy as np
from sklearn.cluster import KMeans

X = np.array([[1], [2], [2], [8], [9], [10]])
km = KMeans(n_clusters=2, random_state=0, n_init=10)
km.fit(X)
print(km.labels_)
```

```text
[1 1 1 0 0 0]
```

Line by line. `X` is a column of six numbers. `KMeans(n_clusters=2)` asks for two groups. `fit` finds the groups. `labels_` says which group each number joined. The small numbers 1, 2, 2 are in one group and 8, 9, 10 are in the other. The group names 0 and 1 are only labels, so on another machine they may be swapped.

### Reinforcement learning

A program called an agent tries actions in a world and gets rewards or penalties. It learns to collect more reward. This is how programs learn to play games or control robots. We will not code it in this course.

## The ML workflow

Every ML project follows nearly the same steps.

1. **Define the problem.** What do you want to predict, and is it a number or a category?
2. **Collect data.** Rows are examples. Columns are facts about each example.
3. **Clean and prepare the data.** Fix missing values, turn text into numbers (lesson 2).
4. **Split the data.** Keep some rows hidden for the final test.
5. **Choose and train a model.** Training is called fitting.
6. **Evaluate.** Measure how well the model does on rows it has never seen (lesson 6).
7. **Improve.** Try better features, other models, other settings (lesson 7).
8. **Deploy and monitor.** Use the model in a real app and watch that it keeps working (lesson 8).

Most of the time in real projects goes into steps 2 and 3. Good data beats a fancy model.

## Your first model

Here is a full supervised learning example. Six students studied for some hours and got marks. We ask the model to predict the mark for 7 hours.

```python
import numpy as np
from sklearn.linear_model import LinearRegression

hours = np.array([[1], [2], [3], [4], [5], [6]])
marks = np.array([45, 50, 58, 62, 70, 75])

model = LinearRegression()
model.fit(hours, marks)
print(model.predict([[7]]))
```

```text
[81.4]
```

Line by line.

- `hours` is the **input**. It is two dimensional: six rows and one column. scikit-learn always wants inputs in this shape.
- `marks` is the **label**: one number per row.
- `LinearRegression()` creates an empty model.
- `fit(hours, marks)` is the learning step. The model looks at the six examples and finds the best straight line.
- `predict([[7]])` asks for the mark of a student who studies 7 hours. The answer 81.4 is an estimate, not a promise.

Inside the model are two learned numbers. You can look at them.

```python
print(model.coef_)
print(model.intercept_)
```

```text
[6.11428571]
38.599999999999994
```

So the model learned: mark is about 38.6 plus 6.1 times hours. Check: 38.6 + 6.114 * 7 = 81.4. We will study this properly in lesson 3.

> Tip: Every scikit-learn model follows the same pattern: create it, `fit` it, then `predict`. Once you know this, you can use any model.

## Where ML is used

- Email: spam filters and smart replies.
- Banks and mobile money: flagging payments that look like fraud.
- Farming: predicting crop disease from leaf photos, or rainfall from past weather.
- Health: helping doctors read X ray images.
- Phones: face unlock, voice typing, translation including Amharic.
- Shops and video sites: recommending what you may like.

## Limits of ML

- A model learns only from the data it saw. Bad or biased data gives bad or biased answers.
- A model finds patterns, not causes. Ice cream sales and drowning both rise in summer, but ice cream does not cause drowning.
- Predictions can be wrong. You must measure how often.
- You need enough examples. Six rows is only for learning the code.

## Common mistakes

- Giving a one dimensional list as input. `model.fit([1, 2, 3], marks)` fails with `ValueError: Expected 2D array, got 1D array instead`. Fix: make the input a column, such as `[[1], [2], [3]]`, or use `array.reshape(-1, 1)`.
- Using `fit` with a different number of rows in inputs and labels. The error says `Found input variables with inconsistent numbers of samples`. Fix: check that both have the same length.
- Thinking a high number from the model is a fact. A predicted mark of 81.4 is a guess based on past students.

## Try it

Copy the first model into a file `first_model.py`. Change the marks list to your own invented marks for the same six hours values and run it. Print the prediction for 7 hours and for 10 hours. You should see two numbers that rise with the hours. Then ask yourself: is a prediction for 10 hours safe if the data only had 1 to 6 hours?

## Exercises

1. Write a plain Python function that gives a mark of 30 plus 6 times hours, and print it for 5 hours. Then explain in one sentence how this differs from a trained model.
2. For each task say regression, classification or clustering: predicting a taxi fare in birr, deciding if a photo shows a cat or a dog, grouping students by their study habits.
3. Change the KMeans example to ask for 3 groups with the data `[[1],[2],[2],[8],[9],[10],[20],[21]]` and print the labels. Describe in words which numbers share a group.

## Quick check

- What is the difference between a feature and a label? Answer: A feature is an input fact about an example. The label is the answer we want to predict.
- Is predicting whether an email is spam regression or classification? Answer: Classification, because the answer is a category.
- Which method call makes a scikit-learn model learn from data? Answer: `fit`.

## Recap

- ML learns rules from examples instead of having us write them.
- AI contains ML, and ML contains deep learning.
- Supervised learning uses labels (regression for numbers, classification for categories). Unsupervised learning finds groups without labels.
- Every project follows the workflow: define, collect, prepare, split, train, evaluate, improve, deploy.
- In scikit-learn you create a model, call `fit`, then call `predict`.
