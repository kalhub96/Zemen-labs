---
title: NumPy Arrays
minutes: 40
---
NumPy is the library that makes numbers fast in Python. Almost every data and machine learning tool, including pandas, is built on it. In this lesson you will learn why NumPy exists and how to create arrays, check their type, shape and size, reshape them and build them with `arange`, `linspace`, `zeros` and `ones`.

## Why NumPy

A normal Python list can hold anything, so Python must check each item every time. That is slow for millions of numbers. A NumPy array holds items of one type packed together in memory, and its math runs in fast compiled code.

It also makes the code shorter. Compare adding 5 to every mark.

```python
marks = [70, 85, 60]
print([m + 5 for m in marks])
print(marks + [5])
```

```text
[75, 90, 65]
[70, 85, 60, 5]
```

With a list, `+` joins lists. You need a comprehension to add to each item. With NumPy, `+` does the math on every item.

```python
import numpy as np

marks = np.array([70, 85, 60])
print(marks + 5)
print(marks * 2)
```

```text
[75 90 65]
[140 170 120]
```

`import numpy as np` loads the library and gives it the short name `np`. Everyone uses this name. Doing math on a whole array without a loop is called vectorization. You will use it all the time.

> Note: Install with `pip install numpy`. Colab already has it. Check the version with `print(np.__version__)`.

## Creating arrays

### From a list

`np.array()` turns a list into an array. A list of lists becomes a 2D array, which is a table of rows and columns.

```python
a = np.array([1, 2, 3])
b = np.array([[1, 2, 3], [4, 5, 6]])
print(a)
print(b)
```

```text
[1 2 3]
[[1 2 3]
 [4 5 6]]
```

A 1D array has one axis, like a row of numbers. A 2D array has two axes: rows first, then columns. Think of a class marks sheet, where each row is a student and each column is a subject.

### zeros, ones and full

```python
print(np.zeros(4))
print(np.ones((2, 3)))
print(np.full((2, 2), 7))
```

```text
[0. 0. 0. 0.]
[[1. 1. 1.]
 [1. 1. 1.]]
[[7 7]
 [7 7]]
```

- `np.zeros(n)` makes n zeros. Pass a tuple like `(2, 3)` for rows and columns.
- `np.ones(shape)` makes ones.
- `np.full(shape, value)` fills with the value you choose.
- `np.eye(3)` makes the identity matrix, with ones on the diagonal.

Notice the dots in `0.` and `1.`. They mean the numbers are floats, not integers. The next section explains.

### arange and linspace

`np.arange` works like `range` but returns an array and accepts decimals.

```python
print(np.arange(5))
print(np.arange(2, 10, 3))
print(np.arange(0, 1, 0.25))
```

```text
[0 1 2 3 4]
[2 5 8]
[0.   0.25 0.5  0.75]
```

The parameters are start, stop and step. The stop is not included.

`np.linspace(start, stop, count)` gives an exact number of evenly spaced values, and it includes the stop.

```python
print(np.linspace(0, 1, 5))
print(np.linspace(10, 20, 3))
```

```text
[0.   0.25 0.5  0.75 1.  ]
[10. 15. 20.]
```

Use `arange` when you know the step size. Use `linspace` when you know how many points you want.

### Random numbers

For practice data, use a random generator. Giving a seed makes results repeat, so you and your friend see the same numbers.

```python
rng = np.random.default_rng(42)
print(rng.integers(50, 100, size=5))
print(rng.random(3).round(3))
```

```text
[54 88 82 71 71]
[0.697 0.094 0.976]
```

`integers(50, 100, size=5)` gives five whole numbers from 50 up to 99. `random(3)` gives three floats between 0 and 1. `round(3)` keeps three decimals.

## The data type: dtype

Every array has one data type, called `dtype`. It tells how each item is stored.

```python
ints = np.array([1, 2, 3])
floats = np.array([1.5, 2, 3])
words = np.array(["a", "bb"])
flags = np.array([True, False])
print(ints.dtype)
print(floats.dtype)
print(words.dtype)
print(flags.dtype)
```

```text
int64
float64
<U2
bool
```

- `int64` is a 64 bit whole number.
- `float64` is a 64 bit decimal number.
- `<U2` means text, with at most 2 characters each.
- `bool` is true or false.

If you mix types, NumPy picks one that fits all. In `floats` above the whole number 2 became 2.0.

```python
mixed = np.array([1, 2.5, True])
print(mixed)
print(mixed.dtype)
```

```text
[1.  2.5 1. ]
float64
```

### Choosing and changing the dtype

Set it when you create the array, or convert later with `astype`, which returns a new array.

```python
a = np.array([1, 2, 3], dtype=float)
print(a)
b = np.array([1.9, 2.1, -3.7])
print(b.astype(int))
c = np.array(["10", "20"])
print(c.astype(int) + 1)
```

```text
[1. 2. 3.]
[ 1  2 -3]
[11 21]
```

Converting floats to int cuts off the decimal part toward zero, it does not round. Use `np.round` first if you want rounding. Text that looks like numbers can be converted too.

> Tip: Use `dtype=np.int32` or `np.float32` to save memory on big data. For this course the defaults are fine.

## Shape, size and dimensions

Three attributes describe an array. They are not functions, so there are no brackets.

```python
sheet = np.array([[70, 80, 90], [60, 65, 75]])
print(sheet.shape)
print(sheet.ndim)
print(sheet.size)
print(len(sheet))
```

```text
(2, 3)
2
6
2
```

- `shape` is a tuple with the length of each axis. Here 2 rows and 3 columns.
- `ndim` is the number of axes.
- `size` is the total number of items.
- `len` is the length of the first axis, which is the number of rows.

### reshape

`reshape` gives the same data a new shape. The total size must stay the same.

```python
x = np.arange(1, 7)
print(x.reshape(2, 3))
print(x.reshape(3, 2))
print(x.reshape(3, -1))
```

```text
[[1 2 3]
 [4 5 6]]
[[1 2]
 [3 4]
 [5 6]]
[[1 2]
 [3 4]
 [5 6]]
```

The number -1 means "work this out for me". With 6 items and 3 rows, NumPy computes 2 columns. If the numbers do not fit, you get an error.

```python
print(x.reshape(4, 2))
```

```text
ValueError: cannot reshape array of size 6 into shape (4,2)
```

Six items cannot fill 4 rows of 2. Other shape tools:

- `a.T` is the transpose. Rows become columns.
- `a.flatten()` or `a.ravel()` turns any array into 1D.
- `a.reshape(-1)` is another way to flatten.

```python
print(sheet.T)
print(sheet.flatten())
```

```text
[[70 60]
 [80 65]
 [90 75]]
[70 80 90 60 65 75]
```

## Common mistakes

- Forgetting the extra brackets for shape. `np.zeros(2, 3)` gives `TypeError: Cannot interpret '3' as a data type`. Write `np.zeros((2, 3))`.
- Writing `np.array(1, 2, 3)` instead of `np.array([1, 2, 3])`. The error is `TypeError: array() takes from 1 to 2 positional arguments but 3 were given` because the numbers must be in one list.
- Mixing a ragged list like `np.array([[1, 2], [3]])`. The error is `ValueError: setting an array element with a sequence. The requested array has an inhomogeneous shape after 1 dimensions. The detected shape was (2,) + inhomogeneous part.` Make all rows the same length.
- Calling `shape()` with brackets. It gives `TypeError: 'tuple' object is not callable`. It is an attribute: `a.shape`.

## Try it

Make an array of the numbers 1 to 12, reshape it into 3 rows and 4 columns to represent three days of cafe sales for four items, print its shape, its dtype, and its transpose. You should see this.

```text
(3, 4)
int64
[[ 1  5  9]
 [ 2  6 10]
 [ 3  7 11]
 [ 4  8 12]]
```

Then change the dtype to float with `astype(float)` and print the array again. Every number should now end with a dot.

## Exercises

1. Create an array of the even numbers from 2 to 20 with `arange`, and print its size.
2. Make a 4 by 4 array filled with the number 9, then convert it to `float32` and print its dtype.
3. Use `linspace` to make 11 values from 0 to 100, reshape them into a column with 11 rows and 1 column, and print the shape.

## Quick check

- Why is a NumPy array faster than a list for math? Answer: It stores one type packed in memory and runs the math in compiled code.
- What does `np.arange(1, 5)` give? Answer: `[1 2 3 4]`. The stop value 5 is not included.
- What is the shape of `np.zeros((3, 2))`? Answer: `(3, 2)`, which means 3 rows and 2 columns.

## Recap

- NumPy arrays hold one type of data and let you do math on all items at once.
- Create arrays with `np.array`, `zeros`, `ones`, `full`, `arange`, `linspace` and the random generator.
- `dtype` is the type of the items. Change it with `astype`.
- `shape`, `ndim` and `size` describe an array. `reshape` changes the shape, and -1 means "compute this".
- Reshape only works when the total number of items stays the same.
