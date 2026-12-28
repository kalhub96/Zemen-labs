---
title: Pandas Series and DataFrames
minutes: 40
---
Pandas is the main tool for working with tables in Python. It builds on NumPy and adds labels, missing value support and many table operations. In this lesson you will create a Series (one column) and a DataFrame (a whole table), then look at it with `head`, `info`, `describe`, `columns` and `dtypes`.

Install with `pip install pandas`. Colab already has it. By tradition we import it as `pd`.

```python
import pandas as pd
print(pd.__version__[0])
```

```text
3
```

The first digit of your version may be 2 or 3. This course works on both. Where the output differs, we say so.

## Series: one labelled column

A Series is a one dimensional array with a label for each item. The labels are called the index.

```python
marks = pd.Series([70, 85, 60], name="maths")
print(marks)
```

```text
0    70
1    85
2    60
Name: maths, dtype: int64
```

The numbers on the left are the default index 0, 1, 2. The last line shows the name and the dtype, the type of the items.

You can choose your own labels.

```python
marks = pd.Series([70, 85, 60], index=["Abebe", "Selam", "Dawit"], name="maths")
print(marks["Selam"])
print(marks.iloc[0])
print(marks.mean())
print(marks + 5)
```

```text
85
70
71.66666666666667
Abebe    75
Selam    90
Dawit    65
Name: maths, dtype: int64
```

`marks["Selam"]` finds by label. `marks.iloc[0]` finds by position. Math works on the whole Series, just like NumPy, and the labels stay attached.

A Series can also be made from a dictionary: the keys become the index.

```python
sales = pd.Series({"coffee": 40, "tea": 25, "cake": 12})
print(sales)
print(sales.sum())
```

```text
coffee    40
tea       25
cake      12
dtype: int64
77
```

## DataFrame: a table

A DataFrame is a table of rows and columns. Each column is a Series, and all columns share the same index. The easiest way to make one is from a dictionary where each key is a column name and each value is a list.

```python
students = pd.DataFrame({
    "name": ["Abebe", "Selam", "Dawit", "Hana", "Yonas"],
    "dept": ["CS", "SE", "CS", "IS", "SE"],
    "year": [2, 1, 3, 2, 2],
    "maths": [70, 90, 55, 88, 62],
    "physics": [65, 85, 60, 92, 70],
})
print(students)
```

```text
    name dept  year  maths  physics
0  Abebe   CS     2     70       65
1  Selam   SE     1     90       85
2  Dawit   CS     3     55       60
3   Hana   IS     2     88       92
4  Yonas   SE     2     62       70
```

The column names are on top and the index is on the left. All lists must have the same length, or you get `ValueError: All arrays must be of the same length`.

### From a list of dictionaries

A list of dictionaries, one per row, also works. Missing keys become `NaN`, which means "not a number" and marks a missing value.

```python
rows = [
    {"item": "coffee", "price": 30, "sold": 40},
    {"item": "tea", "price": 20, "sold": 25},
    {"item": "cake", "price": 45},
]
cafe = pd.DataFrame(rows)
print(cafe)
```

```text
     item  price  sold
0  coffee     30  40.0
1     tea     20  25.0
2    cake     45   NaN
```

### From a list of lists

Pass the data and the column names. You can also set the index.

```python
bus = pd.DataFrame(
    [["Piazza", 5], ["Bole", 12], ["Mexico", 0]],
    columns=["stop", "minutes_late"],
    index=["a", "b", "c"],
)
print(bus)
```

```text
     stop  minutes_late
a  Piazza             5
b    Bole            12
c  Mexico             0
```

## Looking at a DataFrame

Real tables are large, so you rarely print them whole. These methods give a quick view.

```python
print(students.head(2))
print(students.tail(2))
print(students.shape)
print(len(students))
```

```text
    name dept  year  maths  physics
0  Abebe   CS     2     70       65
1  Selam   SE     1     90       85
    name dept  year  maths  physics
3   Hana   IS     2     88       92
4  Yonas   SE     2     62       70
(5, 5)
5
```

- `head(n)` shows the first n rows. The default is 5.
- `tail(n)` shows the last n rows.
- `shape` is a tuple `(rows, columns)`. It is an attribute, with no brackets.

### columns, index and dtypes

```python
print(students.columns)
print(list(students.columns))
print(students.index)
print(students.dtypes)
```

```text
Index(['name', 'dept', 'year', 'maths', 'physics'], dtype='str')
['name', 'dept', 'year', 'maths', 'physics']
RangeIndex(start=0, stop=5, step=1)
name         str
dept         str
year       int64
maths      int64
physics    int64
dtype: object
```

`dtypes` lists the type of every column. Whole numbers are `int64`. Text columns are `object` in pandas 2 and `str` in pandas 3. Decimals are `float64`.

### info

`info()` gives a summary: how many rows, each column with the count of items that are not missing, the dtype, and memory use. It prints directly, so do not wrap it in `print`.

```python
cafe.info()
```

```text
<class 'pandas.DataFrame'>
RangeIndex: 3 entries, 0 to 2
Data columns (total 3 columns):
 #   Column  Non-Null Count  Dtype
---  ------  --------------  -----
 0   item    3 non-null      str
 1   price   3 non-null      int64
 2   sold    2 non-null      float64
dtypes: float64(1), int64(1), str(1)
memory usage: 204.0 bytes
```

Here `sold` has 2 non-null values out of 3. That tells you one value is missing, and that pandas stored it as a float, because `NaN` is a float. Missing data is the topic of lesson 7.

> Note: The outputs in this course come from pandas 3. In pandas 2 text columns show as `object`, the first line of `info()` reads `pandas.core.frame.DataFrame`, and the memory number can differ.

### describe

`describe()` gives statistics for the numeric columns.

```python
print(students[["maths", "physics"]].describe())
```

```text
           maths    physics
count   5.000000   5.000000
mean   73.000000  74.400000
std    15.556349  13.575714
min    55.000000  60.000000
25%    62.000000  65.000000
50%    70.000000  70.000000
75%    88.000000  85.000000
max    90.000000  92.000000
```

- `count` is the number of values that are not missing.
- `mean` is the average and `std` the standard deviation.
- `min` and `max` are the extremes.
- `25%`, `50%` and `75%` are quartiles. 50% is the median.

Use `students.describe(include="all")` to include text columns as well.

## Getting one or more columns

Square brackets with a name give a Series. Brackets with a list give a smaller DataFrame.

```python
print(students["name"])
print(students[["name", "maths"]])
```

```text
0    Abebe
1    Selam
2    Dawit
3     Hana
4    Yonas
Name: name, dtype: str
    name  maths
0  Abebe     70
1  Selam     90
2  Dawit     55
3   Hana     88
4  Yonas     62
```

Note the double brackets in the second line: the inner brackets make the list, the outer brackets select. A column can also be read as `students.maths`, but this fails for names with spaces and can clash with method names, so prefer the brackets.

A Series from a column has methods for summarising.

```python
print(students["maths"].mean())
print(students["maths"].max())
print(students["dept"].unique().tolist())
print(students["dept"].value_counts())
```

```text
73.0
90
['CS', 'SE', 'IS']
dept
CS    2
SE    2
IS    1
Name: count, dtype: int64
```

`unique()` lists the different values. `value_counts()` counts how many times each appears, biggest first. Both are very useful for exploring categories.

## A first calculation

A new column is made by assigning to a name that does not exist yet. The math works on the whole column at once.

```python
students["total"] = students["maths"] + students["physics"]
students["average"] = students["total"] / 2
print(students[["name", "total", "average"]])
```

```text
    name  total  average
0  Abebe    135     67.5
1  Selam    175     87.5
2  Dawit    115     57.5
3   Hana    180     90.0
4  Yonas    132     66.0
```

## Common mistakes

- Columns of different length. `pd.DataFrame({"a": [1, 2], "b": [1]})` gives `ValueError: All arrays must be of the same length`. Check every list.
- A wrong column name. `students["Maths"]` gives `KeyError: 'Maths'` because names are case sensitive. Print `students.columns` to see the real names.
- Using `shape()` or `columns()` with brackets. `students.shape()` gives `TypeError: 'tuple' object is not callable`. They are attributes.
- Using single brackets for two columns. `students["name", "maths"]` gives `KeyError: ('name', 'maths')`. Use `students[["name", "maths"]]`.

## Try it

Create a DataFrame called `menu` with columns `item`, `price` and `sold` and four rows of your choice. Add a column `revenue` that is price times sold. Print the head, then print the total revenue with `menu["revenue"].sum()`.

With coffee 30 by 40, tea 20 by 25, cake 45 by 12 and juice 25 by 10, you should get a total of 2490.

## Exercises

1. Build a DataFrame of five bus stops with columns `stop` and `minutes_late`. Print its shape and dtypes.
2. For your student table, print the `describe()` of only the `year` column.
3. Add a column `passed` that is `True` where the average is at least 60. Then use `value_counts()` on it.

## Quick check

- What is the difference between a Series and a DataFrame? Answer: A Series is one labelled column. A DataFrame is a table of several Series that share an index.
- Which method shows the number of non missing values for each column? Answer: `info()`, and `describe()` shows it as `count` for numeric columns.
- How do you select two columns called a and b? Answer: With a list inside brackets: `df[["a", "b"]]`.

## Recap

- A Series is one labelled column. A DataFrame is a table of Series with a shared index.
- Build a DataFrame from a dictionary of lists, a list of dictionaries or a list of lists.
- Use `head`, `tail`, `shape`, `columns`, `dtypes`, `info` and `describe` to understand a table.
- `df["col"]` gives a Series and `df[["a", "b"]]` gives a DataFrame.
- Assigning to a new column name creates a new column from math on existing ones.
