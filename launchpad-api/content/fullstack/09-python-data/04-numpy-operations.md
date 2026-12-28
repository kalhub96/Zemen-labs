---
title: NumPy Operations
minutes: 45
---
Now that you can create arrays, you will learn to work with them: pick out items with indexing and slicing, filter with boolean masks, do math on whole arrays, combine arrays of different shapes with broadcasting, and summarise data with `sum`, `mean`, `std` and the `axis` option.

We will use one small data set all through the lesson: marks of five students in three subjects.

```python
import numpy as np

names = np.array(["Abebe", "Selam", "Dawit", "Hana", "Yonas"])
marks = np.array([
    [70, 65, 80],
    [90, 85, 95],
    [55, 60, 40],
    [88, 92, 79],
    [62, 70, 68],
])
print(marks.shape)
```

```text
(5, 3)
```

Each row is a student. The columns are Maths, Physics and English.

## Indexing

Positions start at 0. For a 2D array write `a[row, column]`.

```python
print(marks[0, 1])
print(marks[2, 2])
print(marks[-1, 0])
print(marks[1])
print(marks[:, 0])
```

```text
65
40
62
[90 85 95]
[70 90 55 88 62]
```

- `marks[0, 1]` is row 0, column 1: Abebe's Physics mark.
- Negative numbers count from the end, so `marks[-1, 0]` is the last student's Maths mark.
- `marks[1]` is the whole second row.
- `marks[:, 0]` means all rows, column 0. The colon alone means "everything on this axis".

Going outside gives `IndexError: index 5 is out of bounds for axis 0 with size 5`.

## Slicing

A slice `start:stop:step` takes a range. The stop is not included, and any part may be left out.

```python
print(marks[1:3])
print(marks[:2, 1:])
print(marks[::2, 0])
print(names[1:4])
```

```text
[[90 85 95]
 [55 60 40]]
[[65 80]
 [85 95]]
[70 55 62]
['Selam' 'Dawit' 'Hana']
```

- `marks[1:3]` is rows 1 and 2.
- `marks[:2, 1:]` is the first two rows and columns from 1 to the end.
- `marks[::2, 0]` is every second row of column 0.

> Warning: A slice is a view, not a copy. Changing it changes the original array. Use `.copy()` when you need an independent array.

```python
part = marks[:2, 0]
part[0] = 0
print(marks[0, 0])
marks[0, 0] = 70
safe = marks[:2, 0].copy()
safe[0] = 1
print(marks[0, 0])
```

```text
0
70
```

The first print shows 0 because `part` shares memory with `marks`. We restored the 70, and the copy left it alone.

### Changing values

You can assign to an index or a slice.

```python
demo = marks.copy()
demo[2, 2] = 50
demo[:, 0] = 100
print(demo)
```

```text
[[100  65  80]
 [100  85  95]
 [100  60  50]
 [100  92  79]
 [100  70  68]]
```

## Vectorized math

Operators work on every item at once. Between two arrays of the same shape, they work item by item.

```python
a = np.array([1, 2, 3])
b = np.array([10, 20, 30])
print(a + b)
print(a * b)
print(b / a)
print(a ** 2)
print(a > 1)
```

```text
[11 22 33]
[10 40 90]
[10. 10. 10.]
[1 4 9]
[False  True  True]
```

Useful math functions work on whole arrays: `np.sqrt`, `np.abs`, `np.round`, `np.exp`, `np.log`, `np.floor`, `np.ceil`.

```python
x = np.array([4, 9, 16])
print(np.sqrt(x))
print(np.round(np.array([2.567, 3.141]), 1))
```

```text
[2. 3. 4.]
[2.6 3.1]
```

> Warning: Arrays of different lengths cannot be added. `np.array([1, 2, 3]) + np.array([1, 2])` gives `ValueError: operands could not be broadcast together with shapes (3,) (2,)`.

## Boolean masks

A comparison gives an array of `True` and `False`. Use it as an index to keep only the items where it is `True`. This is called a boolean mask, and it is how you filter data.

```python
maths = marks[:, 0]
mask = maths >= 70
print(mask)
print(maths[mask])
print(names[mask])
```

```text
[ True  True False  True False]
[70 90 88]
['Abebe' 'Selam' 'Hana']
```

`names[mask]` uses the same mask on another array of the same length to find who passed. Combine conditions with `&` for and, `|` for or, `~` for not. Each condition needs brackets.

```python
good = (marks[:, 0] >= 70) & (marks[:, 1] >= 70)
print(names[good])
low = (marks[:, 2] < 50) | (marks[:, 2] > 90)
print(names[low])
print(names[~good])
```

```text
['Selam' 'Hana']
['Selam' 'Dawit']
['Abebe' 'Dawit' 'Yonas']
```

> Warning: Using `and` or `or` on arrays fails with `ValueError: The truth value of an array with more than one element is ambiguous. Use a.any() or a.all()`. Use `&` and `|` with brackets.

You can also change values through a mask. Here we cap all marks above 90.

```python
capped = marks.copy()
capped[capped > 90] = 90
print(capped.max())
print(np.where(marks >= 50, "pass", "fail")[:, 2])
```

```text
90
['pass' 'pass' 'fail' 'pass' 'pass']
```

`np.where(condition, a, b)` picks `a` where the condition is true and `b` elsewhere.

## Broadcasting

Broadcasting lets NumPy combine arrays of different shapes. The smaller array is stretched to match the bigger one, without copying data. The rule: compare shapes from the right; two sizes match if they are equal or one of them is 1.

```python
print(marks + 5)
bonus = np.array([0, 5, 10])
print(marks + bonus)
```

```text
[[ 75  70  85]
 [ 95  90 100]
 [ 60  65  45]
 [ 93  97  84]
 [ 67  75  73]]
[[ 70  70  90]
 [ 90  90 105]
 [ 55  65  50]
 [ 88  97  89]
 [ 62  75  78]]
```

A single number is stretched to every item. The bonus array has shape `(3,)`, so it is repeated for every row: 0 added to Maths, 5 to Physics, 10 to English.

To add a different value for each student, the array needs a column shape `(5, 1)`.

```python
per_student = np.array([[1], [2], [3], [4], [5]])
print((marks + per_student)[:, 0])
```

```text
[71 92 58 92 67]
```

`[[1], [2], ...]` has shape `(5, 1)`. It is stretched across the three columns. If shapes cannot match, such as `(5, 3)` with `(2,)`, you get the broadcast `ValueError` shown earlier.

## Summary statistics and axis

```python
print(marks.sum())
print(marks.mean())
print(marks.max(), marks.min())
print(marks.std().round(2))
```

```text
1099
73.26666666666667
95 40
15.05
```

- `sum` adds all items.
- `mean` is the average.
- `max` and `min` give the biggest and smallest.
- `std` is the standard deviation: how spread out the values are. Small means the numbers are close to the mean.
- `np.median(a)` is the middle value. `argmax` and `argmin` give the position of the biggest and smallest.

### The axis argument

On a 2D array, `axis` chooses the direction. `axis=0` works down the rows, giving one result per column. `axis=1` works across the columns, giving one result per row.

```python
print(marks.mean(axis=0).round(1))
print(marks.mean(axis=1).round(1))
print(marks.sum(axis=1))
best = marks.sum(axis=1).argmax()
print(names[best])
```

```text
[73.  74.4 72.4]
[71.7 90.  51.7 86.3 66.7]
[215 270 155 259 200]
Selam
```

The first line is the class average for each subject. The second is each student's average. `argmax()` found that Selam has the highest total.

> Tip: To remember: `axis=0` removes the rows axis, so you get a result per column. `axis=1` removes the columns axis, so you get a result per row.

## Common mistakes

- Forgetting the brackets around each comparison. `marks[:, 0] >= 70 & marks[:, 1] >= 70` gives `ValueError: The truth value of an array with more than one element is ambiguous. Use a.any() or a.all()`, because `&` is calculated before the comparisons. Write `(cond1) & (cond2)`.
- Expecting a slice to be a copy. Changing a slice changes the original. Use `.copy()`.
- Using the wrong axis and getting the wrong length. If you expected 5 student averages and got 3 numbers, swap `axis=0` for `axis=1`.

## Try it

Using the `marks` array, find the names of students whose average mark is 75 or more, and print each name with the average rounded to one decimal. Expected output:

```text
Selam 90.0
Hana 86.3
```

Hint: `avg = marks.mean(axis=1)`, then a mask `avg >= 75`, then a `for` loop over `zip(names[mask], avg[mask])`.

## Exercises

1. Print the highest English mark and the name of the student who got it.
2. Add 5 marks to every Physics mark with a slice assignment, but do not let any mark go above 100. Use `np.minimum` or a mask.
3. Standardise the Maths column: subtract its mean and divide by its standard deviation. Print the result rounded to 2 decimals.

## Quick check

- What does `a[:, 2]` select? Answer: Every row of column 2.
- What does `axis=1` mean in `a.mean(axis=1)`? Answer: Calculate across the columns, giving one result per row.
- Why do we write `(a > 1) & (a < 5)` with brackets? Answer: `&` binds tighter than the comparisons, so without brackets it gives a wrong result or an error.

## Recap

- Index with `a[row, col]`. Slices use `start:stop:step` and are views, not copies.
- Math on arrays happens item by item, with no loops.
- Boolean masks filter data. Combine them with `&`, `|` and `~`.
- Broadcasting stretches a smaller array to match a bigger one when shapes are equal or 1.
- `sum`, `mean`, `std`, `max` and `min` summarise data, and `axis` picks the direction.
