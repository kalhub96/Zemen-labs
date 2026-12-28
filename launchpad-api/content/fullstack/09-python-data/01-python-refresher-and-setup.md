---
title: Python Refresher and Setup
minutes: 40
---
Python is the most popular language for data work. It is easy to read and it has strong tools for numbers, tables and charts. In this lesson you will install Python, run your first program in three different ways, and refresh the core ideas: variables, types, input, f strings, `if`, `for` and `while`.

All examples in this course use Python 3.12 or newer. Every example is small and carries its own data, so nothing needs to be downloaded.

## Setting up Python

You have three easy options. Pick the one that fits your computer.

- Install Python on your laptop from the official site python.org. On Windows, tick the box "Add python.exe to PATH" in the installer. On Ubuntu Python is usually already there.
- Use Jupyter Notebook, a page in your browser where you write code in cells and see results under each cell. Install it later with `pip install notebook`.
- Use Google Colab at colab.research.google.com. It needs only a browser and a Google account, and numpy, pandas and matplotlib are already installed. This is the best choice if your laptop is slow or your internet is limited at home, because you can work in the lab.

To check that Python works, open a terminal (on Windows, Command Prompt or PowerShell) and type the first line below. On Windows the command may be `py` instead of `python3`.

```bash
python3 --version
```

```text
Python 3.12.3
```

Your number may be different. Any 3.10 or newer is fine for this course.

### Installing the libraries

A library (also called a package) is code written by other people that you can reuse. `pip` is the tool that installs them. This course needs three.

```bash
pip install numpy pandas matplotlib
```

> Note: If `pip` is not found, try `python3 -m pip install numpy pandas matplotlib`. This form always works because it asks Python itself to run pip.

## Three ways to run Python

### The REPL

REPL means read, evaluate, print, loop. Type `python3` in the terminal and you get a prompt `>>>`. You type one line, Python runs it and shows the answer at once. It is perfect for quick tests. Type `exit()` to leave.

```text
>>> 2 + 3
5
>>> "ab" * 3
'ababab'
```

### A script file

A script is a text file that ends in `.py`. Save the code below as `hello.py`, then run it with `python3 hello.py` in the same folder.

```python
print("Hello, Zemen Labs")
print(2 + 3)
```

```text
Hello, Zemen Labs
5
```

`print()` is a function that shows values on the screen. Text goes inside quotes. In a script nothing is shown unless you call `print`. In the REPL and in notebooks the last value is shown automatically.

### Notebooks

In Jupyter or Colab, write code in a cell and press Shift and Enter to run it. The value of the last line of a cell is displayed under the cell. We will use this style often in later lessons.

> Tip: A line that starts with the hash sign is a comment. Python ignores it. You can also write a comment at the end of a line, as in `x = 5  # students`.

## Variables and types

A variable is a name that points to a value. You create it with `=`. There is no need to declare a type.

```python
name = "Abebe"
age = 19
height = 1.72
passed = True
print(name, age, height, passed)
```

```text
Abebe 19 1.72 True
```

Every value has a type. Use `type()` to see it.

```python
print(type(name))
print(type(age))
print(type(height))
print(type(passed))
```

```text
<class 'str'>
<class 'int'>
<class 'float'>
<class 'bool'>
```

- `str` is text, in single or double quotes.
- `int` is a whole number.
- `float` is a number with a decimal point.
- `bool` is `True` or `False`. Capital first letter is required.

Variable names use letters, digits and underscores, cannot start with a digit, and are case sensitive. Use lowercase words joined by underscores, like `total_sales`.

### Arithmetic

```python
a = 17
b = 5
print(a + b)
print(a - b)
print(a * b)
print(a / b)
print(a // b)
print(a % b)
print(a ** 2)
```

```text
22
12
85
3.4
3
2
289
```

- `/` always gives a float, even for `10 / 2` which gives `5.0`.
- `//` is floor division. It drops the decimal part.
- `%` is the remainder. It is useful to test even numbers: `n % 2 == 0`.
- `**` is power.

### Converting types

Use `int()`, `float()` and `str()` to convert.

```python
print(int("42") + 8)
print(float("2.5") * 2)
print("Score: " + str(90))
```

```text
50
5.0
Score: 90
```

> Warning: Python does not mix text and numbers automatically. `"Score: " + 90` stops with an error, shown next.

```python
print("Score: " + 90)
```

```text
TypeError: can only concatenate str (not "int") to str
```

The fix is `str(90)`, or better, an f string, which we meet soon.

## Input and f strings

`input()` asks the user to type something. It always returns text, even if the user types digits.

```python
name = input("Your name: ")
score = int(input("Your score: "))
print(f"{name} scored {score}")
print(f"Next year: {score + 10}")
```

```text
Your name: Hana
Your score: 85
Hana scored 85
Next year: 95
```

The words `Hana` and `85` are typed by the user. The `int(...)` around `input` turns the text into a number. If you forget it, `score + 10` fails with `TypeError: can only concatenate str (not "int") to str`.

An f string is a string that starts with `f` before the quote. Anything inside curly braces is calculated and put into the text. You can format numbers after a colon.

```python
price = 12.5
qty = 3
total = price * qty
print(f"Total: {total}")
print(f"Total: {total:.2f} birr")
print(f"Big: {1234567:,}")
print(f"Rate: {0.256:.1%}")
```

```text
Total: 37.5
Total: 37.50 birr
Big: 1,234,567
Rate: 25.6%
```

- `:.2f` means two digits after the point.
- `:,` adds thousands separators.
- `:.1%` multiplies by 100 and adds a percent sign.

## Making decisions with if

`if` runs a block only when a condition is true. The block is the indented lines below. Indentation (four spaces) is how Python knows what belongs inside.

```python
mark = 72
if mark >= 85:
    grade = "A"
elif mark >= 70:
    grade = "B"
elif mark >= 50:
    grade = "C"
else:
    grade = "F"
print(grade)
```

```text
B
```

Python checks from the top and takes the first branch that is true. `elif` means else if. `else` runs when nothing above was true.

Comparison operators: `==` equal, `!=` not equal, `<`, `>`, `<=`, `>=`. Combine conditions with `and`, `or`, `not`.

```python
attendance = 90
if mark >= 50 and attendance >= 75:
    print("Eligible")
```

```text
Eligible
```

> Warning: `=` stores a value and `==` compares. Writing `if mark = 50:` gives `SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?`.

## Repeating with for and while

A `for` loop goes through a collection one item at a time. `range(n)` gives the numbers 0 up to n minus 1.

```python
for i in range(3):
    print("Round", i)
```

```text
Round 0
Round 1
Round 2
```

`range(start, stop, step)` is also possible. `range(1, 10, 3)` gives 1, 4, 7. The stop value is never included.

```python
total = 0
for mark in [70, 85, 60]:
    total = total + mark
print(total)
print(total / 3)
```

```text
215
71.66666666666667
```

A `while` loop repeats as long as its condition stays true. Make sure something inside changes the condition, or the loop never ends.

```python
count = 3
while count > 0:
    print(count)
    count -= 1
print("Go")
```

```text
3
2
1
Go
```

`count -= 1` is short for `count = count - 1`. In the same way `+=`, `*=` also exist.

### break and continue

- `break` leaves the loop immediately.
- `continue` skips to the next round.

```python
for n in range(1, 8):
    if n == 3:
        continue
    if n == 6:
        break
    print(n)
```

```text
1
2
4
5
```

## Common mistakes

- Wrong indentation. A line that should be inside a block but is not indented gives `IndentationError: expected an indented block after 'if' statement on line 2`. Indent the body by four spaces.
- Forgetting the colon after `if`, `for` or `while`. The error is `SyntaxError: expected ':'`. Add the colon.
- Using a name that does not exist, usually a spelling or capital letter mistake. `Print("x")` gives `NameError: name 'Print' is not defined`. Python is case sensitive.
- Using `input` result as a number without converting. `"5" + 1` gives a `TypeError`. Wrap with `int()` or `float()`.

## Try it

Write a script `bill.py` that asks for the price of one coffee and how many cups, then prints the total with two decimals. If the total is more than 100, print "Discount applied" and reduce the total by 10 percent.

For price 30 and 4 cups the screen should show this.

```text
Price: 30
Cups: 4
Total: 120.00
Discount applied
Final: 108.00
```

## Exercises

1. Store your name and year of study in variables and print one sentence with an f string.
2. Use a `for` loop and `range` to print the multiplication table of 7 from 1 to 10.
3. Use a `while` loop that keeps asking for a mark until the user types a number between 0 and 100, then prints it.

## Quick check

- What does `7 // 2` give? Answer: 3, because floor division drops the decimal part.
- What type does `input()` always return? Answer: `str`, text.
- How does Python know which lines belong inside an `if`? Answer: By indentation, usually four spaces.

## Recap

- Install Python and run code in the REPL, a script file or a notebook such as Google Colab.
- Variables hold values of types `str`, `int`, `float` and `bool`. Check with `type()`.
- `input()` returns text, so convert with `int()` or `float()` when you need numbers.
- f strings like `f"{x:.2f}"` build text and format numbers.
- `if`, `elif`, `else` choose a path. `for` and `while` repeat. Indentation marks blocks.
