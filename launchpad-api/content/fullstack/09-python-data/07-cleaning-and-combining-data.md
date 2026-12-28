---
title: Cleaning and Combining Data
minutes: 45
---
Real data is messy. It has empty cells, repeated rows, numbers stored as text and names typed in five different ways. Analysts spend most of their time cleaning. In this lesson you will find and fix missing values, remove duplicates, convert types, clean text, summarise groups with `groupby` and join two tables with `merge`.

Here is a small messy table of cafe orders. We load it from text, as in the last lesson.

```python
import io
import pandas as pd

text = """order,customer,item,price,qty
1,  abebe ,Coffee,30,2
2,SELAM,tea,20,
3,Dawit,Coffee,30,1
3,Dawit,Coffee,30,1
4,hana,CAKE,45,2
5,Yonas,Tea,,3
6,selam,coffee,30,4
"""
orders = pd.read_csv(io.StringIO(text))
print(orders)
```

```text
   order  customer    item  price  qty
0      1    abebe   Coffee   30.0  2.0
1      2     SELAM     tea   20.0  NaN
2      3     Dawit  Coffee   30.0  1.0
3      3     Dawit  Coffee   30.0  1.0
4      4      hana    CAKE   45.0  2.0
5      5     Yonas     Tea    NaN  3.0
6      6     selam  coffee   30.0  4.0
```

We can see problems already: extra spaces, mixed capitals, two missing numbers (`NaN`) and order 3 twice.

## Missing values

A missing value appears as `NaN` in numbers, or `NaN` and `None` in text. First, find them.

```python
print(orders.isna())
print(orders.isna().sum())
```

```text
   order  customer   item  price    qty
0  False     False  False  False  False
1  False     False  False  False   True
2  False     False  False  False  False
3  False     False  False  False  False
4  False     False  False  False  False
5  False     False  False   True  False
6  False     False  False  False  False
order       0
customer    0
item        0
price       1
qty         1
dtype: int64
```

`isna()` gives `True` where a value is missing. Chaining `.sum()` counts the `True` values per column, which is the fastest way to see where the gaps are. `notna()` is the opposite.

### Dropping with dropna

```python
print(orders.dropna())
print(orders.dropna(subset=["qty"]).shape)
```

```text
   order  customer    item  price  qty
0      1    abebe   Coffee   30.0  2.0
2      3     Dawit  Coffee   30.0  1.0
3      3     Dawit  Coffee   30.0  1.0
4      4      hana    CAKE   45.0  2.0
6      6     selam  coffee   30.0  4.0
(6, 5)
```

`dropna()` removes every row with any missing value. `subset=[...]` looks only at the columns you name. Dropping is simple but you lose data, so use it when few rows are affected.

### Filling with fillna

`fillna(value)` replaces missing values. A common choice for numbers is the median or mean. For counts, a sensible default such as 1 may be right.

```python
clean = orders.copy()
clean["qty"] = clean["qty"].fillna(1)
clean["price"] = clean["price"].fillna(clean["price"].median())
print(clean[["order", "price", "qty"]])
```

```text
   order  price  qty
0      1   30.0  2.0
1      2   20.0  1.0
2      3   30.0  1.0
3      3   30.0  1.0
4      4   45.0  2.0
5      5   30.0  3.0
6      6   30.0  4.0
```

The median price is 30, so order 5 got 30. Other options are `ffill()` which copies the previous value down, and `fillna({"qty": 1, "price": 0})` which fills each column with its own value.

> Tip: Decide why a value is missing before filling it. Filling with zero is wrong if zero would change your average.

## Duplicates

```python
print(orders.duplicated())
print(orders.duplicated().sum())
```

```text
0    False
1    False
2    False
3     True
4    False
5    False
6    False
dtype: bool
1
```

`duplicated()` marks a row `True` if an identical row appeared earlier. Remove them with `drop_duplicates`.

```python
clean = clean.drop_duplicates()
print(len(clean))
print(len(orders.drop_duplicates(subset=["order"])))
```

```text
6
6
```

Use `subset` to compare only some columns, and `keep="last"` to keep the last copy instead of the first.

## Converting types

A column may have the wrong type. Use `astype` for clean data, `pd.to_numeric` and `pd.to_datetime` for messy data.

```python
clean["qty"] = clean["qty"].astype(int)
print(clean.dtypes[["price", "qty"]])
```

```text
price    float64
qty        int64
dtype: object
```

`qty` was float because of the missing values. After filling we can store whole numbers. `astype(int)` fails on a column that still has `NaN`.

```python
raw = pd.Series(["10", "25", "n/a", "40"])
print(pd.to_numeric(raw, errors="coerce"))
dates = pd.to_datetime(pd.Series(["2025-03-01", "2025-03-15"]))
print(dates.dt.day_name().tolist())
print(dates.dt.month.tolist())
```

```text
0    10.0
1    25.0
2     NaN
3    40.0
dtype: float64
['Saturday', 'Saturday']
[3, 3]
```

`errors="coerce"` turns bad values into `NaN` instead of stopping. Without it you get `ValueError: Unable to parse string "n/a" at position 2`. After `to_datetime`, the `.dt` tools give the day name, month, year and more.

## Cleaning text

The `.str` tools apply a text method to every item. They skip missing values.

```python
clean["customer"] = clean["customer"].str.strip().str.title()
clean["item"] = clean["item"].str.lower()
print(clean[["customer", "item"]])
```

```text
  customer    item
0    Abebe  coffee
1    Selam     tea
2    Dawit  coffee
4     Hana    cake
5    Yonas     tea
6    Selam  coffee
```

- `strip()` removes spaces at both ends.
- `lower()`, `upper()` and `title()` change capitals.
- `replace("a", "b")` swaps text. Add `regex=True` for patterns.
- `contains("x")` and `startswith("x")` test text.
- `split(" ")` splits into lists. `len()` counts characters.

Now "abebe" and "  abebe " are the same value, and Selam appears twice with the same spelling. Fixing text before grouping is very important.

## groupby and aggregation

`groupby` splits the table into groups by a column, applies a calculation to each group and combines the results. It answers questions such as "how much did each item earn?".

```python
clean["revenue"] = clean["price"] * clean["qty"]
print(clean.groupby("item")["revenue"].sum())
print(clean.groupby("customer")["qty"].mean())
```

```text
item
cake       90.0
coffee    210.0
tea       110.0
Name: revenue, dtype: float64
customer
Abebe    2.0
Dawit    1.0
Hana     2.0
Selam    2.5
Yonas    3.0
Name: qty, dtype: float64
```

Read it left to right: group by `item`, pick the `revenue` column, take the sum. The group names become the index.

### Several calculations at once

```python
summary = clean.groupby("item").agg(
    orders=("order", "count"),
    total_qty=("qty", "sum"),
    avg_price=("price", "mean"),
)
print(summary)
```

```text
        orders  total_qty  avg_price
item
cake         1          2       45.0
coffee       3          7       30.0
tea          2          4       25.0
```

Each keyword is the new column name. The tuple is the source column and the function: `"sum"`, `"mean"`, `"count"`, `"min"`, `"max"`, `"median"`. Use `.reset_index()` to turn the group names back into a column, and `.sort_values(...)` to order the result.

## Combining tables with merge

Data often sits in several tables. `merge` joins them on a shared column, like a SQL join.

```python
prices = pd.DataFrame({
    "item": ["coffee", "tea", "cake", "juice"],
    "category": ["drink", "drink", "food", "drink"],
})
joined = clean.merge(prices, on="item", how="left")
print(joined[["order", "item", "category", "revenue"]])
print(joined.groupby("category")["revenue"].sum())
```

```text
   order    item category  revenue
0      1  coffee    drink     60.0
1      2     tea    drink     20.0
2      3  coffee    drink     30.0
3      4    cake     food     90.0
4      5     tea    drink     90.0
5      6  coffee    drink    120.0
category
drink    320.0
food      90.0
Name: revenue, dtype: float64
```

- `on="item"` is the column that appears in both tables. If the names differ, use `left_on` and `right_on`.
- `how="inner"` keeps only matching rows. This is the default.
- `how="left"` keeps all rows of the left table, with `NaN` where there is no match.
- `how="outer"` keeps all rows from both.

Juice was in `prices` but nobody ordered it, so a left merge does not show it. To stack tables with the same columns on top of each other use `pd.concat([a, b], ignore_index=True)`.

## Common mistakes

- Cleaning text after grouping. Groups like "Tea" and "tea" are counted separately. Clean first, group second.
- Calling `astype(int)` with missing values. The error is `ValueError: cannot convert float NaN to integer`. Fill or drop first, or use `to_numeric`.
- Merging on a column that has different capitals or spaces in each table. Rows do not match and a left merge fills `NaN`. Clean both columns first.
- Forgetting that `dropna` and `fillna` return new tables. Without assigning the result, the original is unchanged.

## Try it

Build a table of bus arrivals with columns `stop` and `late`, using these rows: Piazza 5, Bole 12, Piazza missing, Mexico 0, Bole 8. Fill the missing value with the median of `late`, then group by stop and print the mean lateness per stop. Piazza should be 6.0 and Bole 10.0.

## Exercises

1. In the orders table, count how many rows have a missing price, then fill them with the mean price.
2. Create two small tables, students and departments, and merge them with a left merge. Find one student with no match.
3. Clean this Series of names with `strip` and `title`: `[" abebe", "SELAM ", "dawit"]`.

## Quick check

- How do you count missing values in each column? Answer: `df.isna().sum()`.
- What does `how="left"` do in a merge? Answer: It keeps every row of the left table and puts `NaN` where the right table has no match.
- Why do we clean text before using `groupby`? Answer: Different spellings of the same value would form separate groups.

## Recap

- `isna().sum()` finds gaps. `dropna` removes them and `fillna` replaces them.
- `duplicated` and `drop_duplicates` remove repeated rows.
- Use `astype`, `to_numeric` and `to_datetime` to fix types.
- The `.str` tools clean text: `strip`, `lower`, `title`, `replace`.
- `groupby` with `agg` summarises groups and `merge` joins tables on a shared column.
