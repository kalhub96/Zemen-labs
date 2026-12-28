---
title: Loading and Selecting Data
minutes: 45
---
Most data starts as a file. In this lesson you will load a CSV into a DataFrame with `read_csv`, select rows and columns with `loc` and `iloc`, filter rows with conditions, sort the table and add new columns. These five skills are what you will use in almost every analysis.

## Loading a CSV

`pd.read_csv(path)` reads a CSV file and returns a DataFrame. To keep our examples free of downloads, we put the CSV text inside the program and wrap it with `io.StringIO`, which makes a string behave like an open file. With a real file you would write `pd.read_csv("sales.csv")` instead.

```python
import io
import pandas as pd

text = """date,item,price,qty,payment
2025-03-01,coffee,30,4,cash
2025-03-01,tea,20,3,cash
2025-03-02,cake,45,2,mobile
2025-03-02,coffee,30,6,mobile
2025-03-03,juice,25,5,cash
2025-03-03,tea,20,2,mobile
2025-03-04,cake,45,1,cash
2025-03-04,coffee,30,3,mobile
"""
sales = pd.read_csv(io.StringIO(text))
print(sales)
```

```text
         date    item  price  qty payment
0  2025-03-01  coffee     30    4    cash
1  2025-03-01     tea     20    3    cash
2  2025-03-02    cake     45    2  mobile
3  2025-03-02  coffee     30    6  mobile
4  2025-03-03   juice     25    5    cash
5  2025-03-03     tea     20    2  mobile
6  2025-03-04    cake     45    1    cash
7  2025-03-04  coffee     30    3  mobile
```

The first line of the text became the column names. Pandas guessed the type of each column. Check it.

```python
print(sales.dtypes)
```

```text
date         str
item         str
price      int64
qty        int64
payment      str
dtype: object
```

`date` is text for now, because pandas does not convert dates unless you ask. `price` and `qty` are integers.

### Useful read_csv options

- `sep=";"` when columns are separated by semicolons or tabs (`sep="\t"`).
- `header=None` when the file has no column names. Then pass `names=[...]`.
- `usecols=["item", "qty"]` to load only some columns.
- `index_col="date"` to use a column as the index.
- `parse_dates=["date"]` to convert a column to real dates.
- `na_values=["-", "n/a"]` to treat extra markers as missing.

```python
small = pd.read_csv(io.StringIO(text), usecols=["item", "qty"])
print(small.head(3))
dated = pd.read_csv(io.StringIO(text), parse_dates=["date"])
print(dated["date"].dtype)
```

```text
     item  qty
0  coffee    4
1     tea    3
2    cake    2
datetime64[us]
```

To save a DataFrame use `to_csv`. Pass `index=False`, or the index is written as an extra column.

```python
sales.to_csv("sales_copy.csv", index=False)
print(pd.read_csv("sales_copy.csv").shape)
```

```text
(8, 5)
```

> Warning: A wrong path gives `FileNotFoundError: [Errno 2] No such file or directory: 'sales.csv'`. Check the file name and the folder you run Python from.

## Selecting rows with iloc

`iloc` selects by integer position, starting at 0, like a NumPy array. The form is `df.iloc[rows, columns]`. The stop of a slice is not included.

```python
print(sales.iloc[0])
print(sales.iloc[1:3])
print(sales.iloc[0:3, [1, 3]])
print(sales.iloc[-1, 2])
```

```text
date       2025-03-01
item           coffee
price              30
qty                 4
payment          cash
Name: 0, dtype: object
         date  item  price  qty payment
1  2025-03-01   tea     20    3    cash
2  2025-03-02  cake     45    2  mobile
     item  qty
0  coffee    4
1     tea    3
2    cake    2
30
```

- `iloc[0]` is the first row, shown as a Series.
- `iloc[1:3]` is rows 1 and 2.
- `iloc[0:3, [1, 3]]` is the first three rows and columns 1 and 3.
- `iloc[-1, 2]` is the last row, third column.

## Selecting with loc

`loc` selects by label: the index labels and the column names. Here the index is 0 to 7 so the labels look like positions, but the difference matters. In `loc`, a slice includes the stop.

```python
print(sales.loc[0:2, ["item", "price"]])
print(sales.loc[3, "item"])
```

```text
     item  price
0  coffee     30
1     tea     20
2    cake     45
coffee
```

Rows 0, 1 and 2 are shown. Now we use the item name as the index to see the label idea clearly.

```python
by_item = sales.set_index("item")
print(by_item.loc["cake"])
print(by_item.loc["tea", "qty"])
```

```text
            date  price  qty payment
item
cake  2025-03-02     45    2  mobile
cake  2025-03-04     45    1    cash
item
tea    3
tea    2
Name: qty, dtype: int64
```

`set_index` makes a column the index. `loc["cake"]` finds every row labelled cake. `reset_index()` moves the index back to a column.

> Tip: Rule of thumb: use `loc` when you think in names and conditions, use `iloc` when you think in positions.

## Filtering rows

Put a condition inside brackets to keep only the rows where it is true. It works like a NumPy mask.

```python
print(sales[sales["qty"] >= 4])
print(sales[sales["item"] == "coffee"][["date", "qty"]])
```

```text
         date    item  price  qty payment
0  2025-03-01  coffee     30    4    cash
3  2025-03-02  coffee     30    6  mobile
4  2025-03-03   juice     25    5    cash
         date  qty
0  2025-03-01    4
3  2025-03-02    6
7  2025-03-04    3
```

The condition `sales["qty"] >= 4` produces a Series of `True` and `False`, one per row. The brackets then keep the `True` rows.

### Several conditions

Use `&` for and, `|` for or and `~` for not, with brackets around each condition.

```python
mobile_coffee = sales[(sales["item"] == "coffee") & (sales["payment"] == "mobile")]
print(mobile_coffee)
cheap_or_big = sales[(sales["price"] < 25) | (sales["qty"] > 5)]
print(len(cheap_or_big))
```

```text
         date    item  price  qty payment
3  2025-03-02  coffee     30    6  mobile
7  2025-03-04  coffee     30    3  mobile
3
```

### isin, between and str.contains

```python
print(sales[sales["item"].isin(["cake", "juice"])]["item"].tolist())
print(sales[sales["price"].between(25, 30)]["item"].tolist())
print(sales[sales["date"].str.contains("03-04")].shape[0])
```

```text
['cake', 'juice', 'cake']
['coffee', 'coffee', 'juice', 'coffee']
2
```

- `isin(list)` keeps rows whose value is in the list.
- `between(a, b)` includes both ends.
- `str.contains(text)` checks text inside strings. More text tools come in lesson 7.

### Filter and pick columns together

`loc` takes a condition and column names in one step. This is the cleanest form.

```python
print(sales.loc[sales["payment"] == "cash", ["item", "qty"]])
```

```text
     item  qty
0  coffee    4
1     tea    3
4   juice    5
6    cake    1
```

> Warning: Writing `sales[sales["item"] == "tea" and sales["qty"] > 2]` gives `ValueError: The truth value of a Series is ambiguous. Use a.empty, a.bool(), a.item(), a.any() or a.all().` Use `&` with brackets.

## Sorting

`sort_values` sorts by one or more columns. It returns a new DataFrame and leaves the original unchanged.

```python
print(sales.sort_values("qty", ascending=False).head(3))
print(sales.sort_values(["item", "qty"])[["item", "qty"]].head(4))
```

```text
         date    item  price  qty payment
3  2025-03-02  coffee     30    6  mobile
4  2025-03-03   juice     25    5    cash
0  2025-03-01  coffee     30    4    cash
     item  qty
6    cake    1
2    cake    2
7  coffee    3
0  coffee    4
```

The second line sorts by item first, then by qty inside each item. Pass `ascending=[True, False]` to mix directions. `sort_index()` sorts by the index.

## Adding and changing columns

Assign to a new name to add a column. Math works on whole columns.

```python
sales["revenue"] = sales["price"] * sales["qty"]
sales["big_sale"] = sales["revenue"] >= 100
print(sales[["item", "revenue", "big_sale"]])
```

```text
     item  revenue  big_sale
0  coffee      120      True
1     tea       60     False
2    cake       90     False
3  coffee      180      True
4   juice      125      True
5     tea       40     False
6    cake       45     False
7  coffee       90     False
```

Change values in selected rows with `loc`.

```python
sales.loc[sales["item"] == "tea", "price"] = 25
print(sales.loc[sales["item"] == "tea", ["item", "price"]])
```

```text
  item  price
1  tea     25
5  tea     25
```

To rename columns use `rename`, and to remove columns use `drop`.

```python
tidy = sales.rename(columns={"qty": "quantity"}).drop(columns=["big_sale"])
print(tidy.columns.tolist())
```

```text
['date', 'item', 'price', 'quantity', 'payment', 'revenue']
```

Most pandas methods return a new DataFrame. The original stays the same unless you assign the result back, as in `sales = sales.sort_values("qty")`.

## Common mistakes

- Using `and` instead of `&`. The error is `ValueError: The truth value of a Series is ambiguous`. Use `&`, `|` and brackets.
- Expecting `sort_values` to change the table. Nothing changes unless you assign the result: `df = df.sort_values("qty")`.
- Using `loc` with a position. `sales.loc[100]` gives `KeyError: 100` when there is no row labelled 100. Use `iloc` for positions.

## Try it

Using the `sales` table, add a `revenue` column (price times qty). Then show the item, qty and revenue of the mobile payment sales where revenue is more than 100. You should see one row.

```text
     item  qty  revenue
3  coffee    6      180
```

## Exercises

1. Load the CSV text and print the number of rows and the names of the columns.
2. Show only the sales of tea and juice, and only the columns `date` and `qty`.
3. Find the date of the sale with the largest revenue using `sort_values` and `iloc[0]`.

## Quick check

- What is the difference between `loc` and `iloc`? Answer: `loc` uses labels and includes the stop of a slice. `iloc` uses integer positions and excludes the stop.
- How do you keep rows where qty is above 3 and payment is cash? Answer: `df[(df["qty"] > 3) & (df["payment"] == "cash")]`.
- Does `df.sort_values("qty")` change `df`? Answer: No. It returns a new sorted DataFrame, so you must assign it to keep it.

## Recap

- `read_csv` loads a file. Options like `usecols`, `parse_dates` and `index_col` shape the result. `to_csv(index=False)` saves it.
- `iloc` selects by position, `loc` selects by label and condition.
- Filter rows with conditions joined by `&`, `|` and `~`, each in brackets. `isin` and `between` help.
- `sort_values` sorts and returns a new table.
- New columns come from math on existing columns. Use `loc` to change selected rows.
