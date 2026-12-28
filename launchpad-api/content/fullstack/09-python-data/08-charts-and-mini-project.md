---
title: Charts and a Mini Project
minutes: 45
---
A table of numbers is hard to read, but a chart shows the pattern at once. In this lesson you will draw line, bar, histogram and scatter charts with **matplotlib**, add titles and labels, and save a chart as a picture file. Then you will use everything from this course to analyse a student grades dataset from the first row to the final findings.

## Your first chart

**matplotlib** is the standard Python library for charts. We use its `pyplot` module and, by habit, import it as `plt`.

```python
import matplotlib.pyplot as plt

days = [1, 2, 3, 4, 5]
cups = [20, 25, 22, 30, 28]

plt.plot(days, cups)
plt.show()
```

- `plt.plot(x, y)` draws a line through the points. `x` and `y` are lists (or numpy arrays or pandas columns) of the same length.
- `plt.show()` opens a window with the chart. The program waits until you close it.

The output is a window, not text. You will see a line chart with the days along the bottom and the cups up the side. The line goes up, dips on day 3, then rises to day 4.

> Note: In a notebook the chart appears under the code cell. On a server with no screen, use `plt.savefig` instead of `plt.show`.

### Titles, labels and a legend

A chart without labels is a puzzle. Always add a title and name both axes, including the unit.

```python
plt.plot(days, cups, marker="o", color="black", label="Coffee")
plt.title("Coffee sold per day")
plt.xlabel("Day")
plt.ylabel("Cups sold")
plt.legend()
plt.grid(True)
plt.show()
```

- `marker="o"` puts a dot on every data point. Other markers are `"s"` (square), `"^"` (triangle) and `"x"`.
- `color` sets the colour, for example `"black"` or `"red"`.
- `label` gives the line a name. `plt.legend()` shows the names in a small box.
- `plt.grid(True)` draws light grid lines so values are easier to read.

## Bar charts

A bar chart compares amounts between categories, such as sections or products.

```python
items = ["Coffee", "Tea", "Cake", "Juice"]
sales = [120, 80, 45, 60]

plt.bar(items, sales, color="gray")
plt.title("Sales by item")
plt.ylabel("Birr (hundreds)")
plt.show()
```

`plt.bar(names, heights)` draws one vertical bar per name. The chart shows four bars. Coffee is the tallest and Cake is the shortest.

## Histograms

A **histogram** shows how values are spread. It cuts the number line into equal ranges called **bins**, and counts how many values fall into each bin. Use it for one numeric column, such as exam marks.

```python
marks = [35, 41, 48, 55, 58, 60, 64, 66, 70, 72, 75, 80, 85, 88, 90, 94]

plt.hist(marks, bins=5, edgecolor="black", color="lightgray")
plt.title("Distribution of marks")
plt.xlabel("Mark")
plt.ylabel("Number of students")
plt.show()
```

- `bins=5` means five bars. More bins show more detail but can look noisy.
- `edgecolor="black"` draws a border so bars are easy to tell apart.
- The height of a bar is a count of students, not a mark.

The chart has five bars from about 35 to 94. The lowest bar is the shortest, with only two students, and the others hold three or four students each.

## Scatter plots

A **scatter plot** puts one dot per row. The x position is one column and the y position is another. It shows whether two things move together.

```python
hours = [2, 3, 4, 6, 8, 9, 11, 12, 14, 15]
score = [41, 46, 55, 61, 69, 70, 79, 88, 90, 92]

plt.scatter(hours, score, color="black")
plt.title("Study hours and final mark")
plt.xlabel("Hours studied per week")
plt.ylabel("Final mark")
plt.show()
```

The dots rise from the bottom left to the top right. This means more study hours go with higher marks. A cloud with no direction would mean no link.

## Saving a chart

Use `plt.savefig` to write the chart to a picture file. Call it before `plt.show`, because `show` clears the chart.

```python
plt.bar(items, sales)
plt.title("Sales by item")
plt.savefig("sales.png", dpi=150, bbox_inches="tight")
print("saved")
```

```text
saved
```

- The file extension decides the format: `.png`, `.jpg`, `.pdf` or `.svg`.
- `dpi=150` sets the sharpness.
- `bbox_inches="tight"` stops labels from being clipped.

The file `sales.png` appears in the folder where you ran the program.

## Mini project: student grades

Now we put it all together. The question: **what makes a student do well in this course?** We follow the steps every analyst follows: load, inspect, clean, explore, chart, conclude.

### Step 1: Load the data

```python
import io
import pandas as pd

text = """student,section,hours,quiz,midterm,final
Abebe,A,10,8,72,80
Selam,A,14,9,85,90
Dawit,B,4,5,48,55
Hana,B,9,7,66,70
Yonas,A,6,6,58,
Meron,C,12,9,80,88
Kidus,C,3,4,40,46
Liya,B,8,7,64,69
Samuel,A,11,8,75,79
Tigist,C,,6,60,66
Biruk,B,2,3,35,41
Ruth,C,13,10,90,94
Ruth,C,13,10,90,94
Nahom,A,7,6,61,65
Eden,B,15,9,88,92
"""
df = pd.read_csv(io.StringIO(text))
print(df.shape)
```

```text
(15, 6)
```

The columns are: section (A, B or C), weekly study hours, quiz mark out of 10, midterm and final marks out of 100.

### Step 2: Inspect and clean

```python
print(df.isna().sum())
print(df.duplicated().sum())
```

```text
student    0
section    0
hours      1
quiz       0
midterm    0
final      1
dtype: int64
1
```

We found three problems: Tigist has no study hours, Yonas has no final mark and Ruth is listed twice. Fix them in this order.

```python
df = df.drop_duplicates()
df["hours"] = df["hours"].fillna(df["hours"].median())
df = df.dropna(subset=["final"])
print(df.shape)
```

```text
(13, 6)
```

- The repeated row of Ruth is dropped.
- A missing study time is filled with the median, a fair middle value.
- A missing final mark cannot be guessed honestly, so we drop that student.

### Step 3: Describe the data

```python
print(df.describe().round(1))
```

```text
       hours  quiz  midterm  final
count   13.0  13.0     13.0   13.0
mean     9.0   7.0     66.5   71.9
std      4.1   2.1     17.7   17.3
min      2.0   3.0     35.0   41.0
25%      7.0   6.0     60.0   65.0
50%      9.0   7.0     66.0   70.0
75%     12.0   9.0     80.0   88.0
max     15.0  10.0     90.0   94.0
```

The mean final mark is 71.9 and the median is 70. Marks range from 41 to 94.

### Step 4: Create new columns

We calculate a course average: 20 percent quiz (scaled to 100), 30 percent midterm and 50 percent final. A student passes with 50 or more.

```python
df["average"] = (df["quiz"] * 10 * 0.2
                 + df["midterm"] * 0.3
                 + df["final"] * 0.5).round(1)
df["result"] = (df["average"] >= 50).map({True: "pass", False: "fail"})
print(df["result"].value_counts())
print(df.sort_values("average", ascending=False).head(3)[["student", "average"]])
```

```text
result
pass    11
fail     2
Name: count, dtype: int64
   student  average
11    Ruth     94.0
14    Eden     90.4
1    Selam     88.5
```

Eleven students pass and two fail (Kidus and Biruk). Ruth, Eden and Selam are the top three.

### Step 5: Compare groups and find links

```python
print(df.groupby("section")["final"].mean().round(1))
print(round(df["hours"].corr(df["final"]), 3))
```

```text
section
A    78.5
B    65.4
C    73.5
Name: final, dtype: float64
0.979
```

Section A has the best mean final mark and section B the lowest. The **correlation** (`corr`) is a number from -1 to 1 that measures how strongly two columns move together. 0.979 is very close to 1, so more study hours go with higher final marks.

### Step 6: Draw the charts

```python
fig, (a, b) = plt.subplots(1, 2, figsize=(9, 3.5))  # 1 row, 2 charts

a.hist(df["final"], bins=5, edgecolor="black", color="lightgray")
a.set_title("Final marks")
a.set_xlabel("Mark")
a.set_ylabel("Students")

b.scatter(df["hours"], df["final"], color="black")
b.set_title("Hours and final mark")
b.set_xlabel("Study hours per week")
b.set_ylabel("Final mark")

fig.tight_layout()
fig.savefig("grades.png", dpi=150)
print("saved grades.png")
```

```text
saved grades.png
```

`plt.subplots(1, 2)` makes one row with two charts and returns the figure and two axes. On an axes the methods are `hist`, `scatter`, `set_title`, `set_xlabel` and `set_ylabel`. The left chart is a histogram of final marks. The right chart is a scatter plot with dots in a clear rising line.

### Step 7: Write the findings

A project is not finished until you say what you found, in plain words.

1. After removing one duplicate and one student without a final mark, 13 of 15 rows remain.
2. The average final mark is 71.9. Eleven students pass the course and two fail.
3. Study hours and final marks are strongly linked (correlation 0.979).
4. Section A has the highest mean final mark (78.5) and section B the lowest (65.4).
5. Limits: only 13 students, so these results may not hold for a whole university. A link is not proof that studying causes the marks.

## Common mistakes

- Forgetting the labels. The chart has no meaning for the reader. Always add a title, and name both axes with units.
- Calling `plt.show()` before `plt.savefig()`. The saved file is empty (a white picture), because `show` clears the figure. Save first.
- Lists of different lengths. The error is `ValueError: x and y must have the same first dimension, but have shapes (5,) and (4,)`. Check `len` of both.

## Try it

Take the `df` from the project. Draw a bar chart of the mean `average` for each section, using `df.groupby("section")["average"].mean()`. Pass `.index` as the names and `.values` as the heights. Add a title and a y label, save it as `sections.png` and print `saved`. You should see three bars and the word saved.

## Exercises

1. Draw a line chart of the numbers `[3, 7, 5, 9, 12]` with a title, axis labels and dot markers.
2. Using the project data, draw a histogram of `quiz` with 4 bins.
3. Draw a scatter plot of `midterm` against `final`. Calculate their correlation and describe the pattern in one sentence.

## Quick check

- Which chart shows how one numeric column is spread out? Answer: A histogram.
- Why call `plt.savefig` before `plt.show`? Answer: `show` clears the figure, so a later save gives an empty picture.
- What does a correlation near 1 mean? Answer: The two columns rise together very strongly.

## Recap

- `plt.plot`, `plt.bar`, `plt.hist` and `plt.scatter` draw line, bar, histogram and scatter charts.
- Always add `title`, `xlabel`, `ylabel`, and use `legend` when there is more than one series.
- `plt.subplots` puts several charts in one figure and `plt.savefig` writes a picture file.
- A project follows these steps: load, inspect, clean, describe, add columns, compare, chart, conclude.
- Write findings in plain words and state the limits of your data.
