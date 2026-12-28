---
title: Functions, Collections and Files
minutes: 45
---
Real data comes in groups: a list of marks, a record for each student, a file of sales. In this lesson you will write functions, store data in lists, tuples, dictionaries and sets, build new lists with comprehensions, and read and write text and CSV files. These tools are the base for NumPy and pandas.

## Functions

A function is a named block of code that you can run many times. Define it with `def`, then call it by name.

```python
def average(marks):
    total = sum(marks)
    return total / len(marks)

print(average([70, 85, 60]))
```

```text
71.66666666666667
```

- `def average(marks):` starts the function. `marks` is a parameter, a name for the input.
- The indented lines are the body.
- `return` sends a value back. A function without `return` gives back `None`.
- `sum` and `len` are built in functions. `sum` adds a list and `len` counts its items.

### Default and keyword arguments

A parameter can have a default value. Callers may pass arguments by name.

```python
def describe(name, mark, pass_mark=50):
    status = "pass" if mark >= pass_mark else "fail"
    return f"{name}: {status}"

print(describe("Selam", 62))
print(describe("Dawit", 62, pass_mark=65))
print(describe(mark=40, name="Yonas"))
```

```text
Selam: pass
Dawit: fail
Yonas: fail
```

`"pass" if condition else "fail"` is a one line if. Parameters with defaults must come after those without.

### Scope

A variable created inside a function exists only there.

```python
def make_total():
    total = 10

make_total()
print(total)
```

```text
NameError: name 'total' is not defined
```

Return the value instead of hoping it escapes.

## Lists

A list is an ordered, changeable collection written in square brackets. Items can be any type.

```python
marks = [70, 85, 60, 92]
print(marks[0])
print(marks[-1])
print(marks[1:3])
print(len(marks))
```

```text
70
92
[85, 60]
4
```

Positions (indexes) start at 0. Negative numbers count from the end. A slice `[1:3]` takes positions 1 and 2, never the stop position.

### Changing a list

```python
marks.append(55)
marks[0] = 75
marks.remove(60)
print(marks)
marks.sort()
print(marks)
print(max(marks), min(marks))
print(85 in marks)
```

```text
[75, 85, 92, 55]
[55, 75, 85, 92]
92 55
True
```

- `append(x)` adds at the end. `insert(i, x)` adds at a position.
- `remove(x)` deletes the first item equal to x. `pop()` removes and returns the last item.
- `sort()` changes the list. `sorted(marks)` gives a new sorted list.
- `in` tests membership.

> Warning: `marks[10]` on a list with 4 items gives `IndexError: list index out of range`.

## Tuples

A tuple is like a list that cannot change. It uses round brackets. Use it for a fixed group, such as a point or a record.

```python
point = (3, 4)
x, y = point
print(x, y)
point[0] = 9
```

```text
3 4
TypeError: 'tuple' object does not support item assignment
```

`x, y = point` is unpacking: each name takes one item. Changing a tuple gives `TypeError: 'tuple' object does not support item assignment`.

## Dictionaries

A dictionary stores pairs of key and value in curly braces. You look up a value by its key, not by position.

```python
student = {"name": "Hana", "year": 2, "marks": [88, 91]}
print(student["name"])
print(student.get("email", "none"))
student["year"] = 3
student["dept"] = "IS"
print(student)
```

```text
Hana
none
{'name': 'Hana', 'year': 3, 'marks': [88, 91], 'dept': 'IS'}
```

- `d[key]` reads a value. A missing key gives `KeyError: 'email'`.
- `d.get(key, default)` is safe and returns the default instead.
- Assigning to a new key adds it. Assigning to an old key replaces it.

### Looping over a dictionary

```python
sales = {"coffee": 40, "tea": 25, "cake": 12}
for item, count in sales.items():
    print(item, count)
print(list(sales.keys()))
print(sum(sales.values()))
```

```text
coffee 40
tea 25
cake 12
['coffee', 'tea', 'cake']
77
```

`keys()`, `values()` and `items()` give the keys, the values and the pairs.

A list of dictionaries is the simplest way to hold a table. Each dictionary is one row. Pandas will later do this for us.

```python
rows = [
    {"name": "Abebe", "mark": 78},
    {"name": "Selam", "mark": 91},
]
for row in rows:
    print(row["name"], row["mark"])
```

```text
Abebe 78
Selam 91
```

## Sets

A set is an unordered collection with no duplicates. It is good for removing repeats and for comparing groups.

```python
bus_stops = ["Piazza", "Mexico", "Piazza", "Bole", "Mexico"]
unique = set(bus_stops)
print(len(unique))
print(sorted(unique))
a = {"Piazza", "Bole"}
b = {"Bole", "Megenagna"}
print(sorted(a & b))
print(sorted(a | b))
print(sorted(a - b))
```

```text
3
['Bole', 'Mexico', 'Piazza']
['Bole']
['Bole', 'Megenagna', 'Piazza']
['Piazza']
```

The order of items in a printed set can change between runs, because sets have no order. That is why we use `sorted` before printing. `&` gives the items in both, `|` gives all items, `-` gives the items only in the first.

> Note: An empty `{}` is a dictionary, not a set. Make an empty set with `set()`.

## Comprehensions

A list comprehension builds a list in one line. The pattern is `[expression for item in collection if condition]`.

```python
marks = [70, 85, 60, 92, 45]
doubled = [m * 2 for m in marks]
passed = [m for m in marks if m >= 50]
labels = ["P" if m >= 50 else "F" for m in marks]
print(doubled)
print(passed)
print(labels)
```

```text
[140, 170, 120, 184, 90]
[70, 85, 60, 92]
['P', 'P', 'P', 'P', 'F']
```

The same idea works for dictionaries.

```python
names = ["Abebe", "Selam", "Dawit"]
lengths = {n: len(n) for n in names}
print(lengths)
```

```text
{'Abebe': 5, 'Selam': 5, 'Dawit': 5}
```

> Tip: If a comprehension becomes hard to read, use a normal `for` loop. Clear code is better than short code.

## Reading and writing files

Use `open` inside a `with` block. The block closes the file for you, even if there is an error. The mode is `"w"` to write, `"r"` to read, `"a"` to append.

```python
with open("notes.txt", "w") as f:
    f.write("first line\n")
    f.write("second line\n")

with open("notes.txt", "r") as f:
    for line in f:
        print(line.strip())
```

```text
first line
second line
```

`\n` is a new line character. `strip()` removes it, along with spaces at both ends. `f.read()` gives the whole file as one string and `f.readlines()` gives a list of lines. A missing file gives `FileNotFoundError: [Errno 2] No such file or directory: 'nofile.txt'`.

### CSV files with the csv module

CSV means comma separated values: a text file where each line is a row and commas separate the columns. Excel can open and save CSV. The `csv` module handles quotes and commas correctly. Always pass `newline=""` when opening.

```python
import csv

cafe = [
    ["item", "price", "sold"],
    ["coffee", 30, 40],
    ["tea", 20, 25],
    ["cake", 45, 12],
]
with open("cafe.csv", "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerows(cafe)

with open("cafe.csv", newline="") as f:
    for row in csv.reader(f):
        print(row)
```

```text
['item', 'price', 'sold']
['coffee', '30', '40']
['tea', '20', '25']
['cake', '45', '12']
```

Notice that every value comes back as text. Convert with `int()` or `float()` yourself. `DictReader` uses the first row as keys, which is easier to read.

```python
revenue = 0
with open("cafe.csv", newline="") as f:
    for row in csv.DictReader(f):
        revenue += int(row["price"]) * int(row["sold"])
print(revenue)
```

```text
2540
```

The total is 1200 for coffee, 500 for tea and 540 for cake. `DictReader` gave `row["price"]` as text, so we converted both numbers before multiplying.

## Common mistakes

- Forgetting `return`. A function that only prints gives back `None`, so `average([1, 2]) + 1` fails with `TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'`. Use `return`.
- Using a missing dictionary key. `student["email"]` gives `KeyError: 'email'`. Use `student.get("email")` or check with `"email" in student`.
- Reading CSV numbers as numbers. `csv` always gives text, so `"30" * 40` repeats the text 40 times instead of multiplying. Convert with `int()` first.
- Opening the file in the wrong folder. `FileNotFoundError` means Python looked in the current folder and did not find it. Print `os.getcwd()` after `import os` to see where you are.

## Try it

Create a file `marks.csv` by code with columns `name,mark` and four students. Then write a function `top_student(path)` that reads the file with `DictReader` and returns the name with the highest mark. Call it and print the result.

If your rows are Abebe 78, Selam 91, Dawit 64, Hana 88, the screen should show:

```text
Selam
```

Hint: keep two variables, `best_name` and `best_mark`, and update them in a loop.

## Exercises

1. Write `is_even(n)` that returns `True` or `False`. Use it in a comprehension to keep the even numbers from `range(1, 11)`.
2. Count how many times each word appears in `"tea coffee tea cake tea coffee"` using a dictionary and a loop.
3. Read a CSV of bus arrivals with columns `stop,minutes_late`, then write a new CSV that holds only the rows where `minutes_late` is more than 5.

## Quick check

- What is the difference between a list and a tuple? Answer: A list can be changed after it is made. A tuple cannot.
- What does `d.get("x", 0)` do when the key `"x"` is missing? Answer: It returns 0 and does not raise an error.
- Why do we open files with `with`? Answer: The file is closed automatically, even if an error happens.

## Recap

- Functions use `def`, parameters and `return`. Defaults make arguments optional.
- Lists are ordered and changeable, tuples are fixed, dictionaries map keys to values, sets keep unique items.
- Comprehensions build lists and dictionaries in one readable line.
- `with open(...)` reads and writes text files. Mode `w` replaces, `a` appends.
- The `csv` module reads and writes tables as text. Convert values to numbers yourself.
