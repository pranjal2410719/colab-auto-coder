export type Problem = { id: string; title: string; category: string; description: string; code: string; expectedOutput: string; timeoutMs: number };

const examples: Array<[string, string, string, string]> = [
  ['Sum of a list', 'lists', 'values = [3, 8, 2, 9]\nprint(sum(values))', '22'],
  ['Largest value', 'lists', 'values = [14, 5, 27, 11]\nprint(max(values))', '27'],
  ['Count even numbers', 'loops', 'values = range(1, 11)\ncount = sum(1 for value in values if value % 2 == 0)\nprint(count)', '5'],
  ['Factorial with a loop', 'math', 'number = 6\nresult = 1\nfor value in range(2, number + 1):\n    result *= value\nprint(result)', '720'],
  ['Reverse a string', 'strings', 'text = "notebook"\nprint(text[::-1])', 'koobeton'],
  ['Word frequency', 'dictionaries', 'words = "red blue red green blue red".split()\ncounts = {word: words.count(word) for word in sorted(set(words))}\nprint(counts)', "{'blue': 2, 'green': 1, 'red': 3}"],
  ['Linear search', 'search', 'items = [4, 12, 7, 19, 3]\ntarget = 19\nprint(items.index(target) if target in items else -1)', '3'],
  ['Sort numbers', 'sorting', 'numbers = [9, 1, 6, 3, 7]\nprint(sorted(numbers))', '[1, 3, 6, 7, 9]'],
  ['Safe division', 'exceptions', 'numerator, denominator = 20, 4\ntry:\n    print(numerator / denominator)\nexcept ZeroDivisionError:\n    print("Cannot divide by zero")', '5.0'],
  ['Rectangle area', 'functions', 'def area(width, height):\n    return width * height\n\nprint(area(7, 5))', '35'],
  ['Unique values', 'sets', 'values = [2, 2, 5, 1, 5, 8]\nprint(sorted(set(values)))', '[1, 2, 5, 8]'],
  ['Fibonacci sequence', 'recursion', 'def fibonacci(n):\n    if n < 2:\n        return n\n    return fibonacci(n - 1) + fibonacci(n - 2)\n\nprint([fibonacci(i) for i in range(8)])', '[0, 1, 1, 2, 3, 5, 8, 13]'],
  ['Class greeting', 'objects', 'class Greeter:\n    def greet(self, name):\n        return f"Hello, {name}!"\n\nprint(Greeter().greet("Colab"))', 'Hello, Colab!'],
  ['Tuple unpacking', 'variables', 'point = (4, 9)\nx, y = point\nprint(f"x={x}, y={y}")', 'x=4, y=9'],
  ['Prime check', 'math', 'number = 29\nis_prime = number > 1 and all(number % divisor for divisor in range(2, int(number ** 0.5) + 1))\nprint(is_prime)', 'True'],
  ['Capitalize words', 'strings', 'sentence = "python makes notebooks useful"\nprint(sentence.title())', 'Python Makes Notebooks Useful'],
  ['Merge dictionaries', 'dictionaries', 'first = {"a": 1, "b": 2}\nsecond = {"b": 5, "c": 8}\nprint(first | second)', "{'a': 1, 'b': 5, 'c': 8}"],
  ['Bubble sort pass', 'sorting', 'values = [5, 1, 4, 2]\nfor index in range(len(values) - 1):\n    if values[index] > values[index + 1]:\n        values[index], values[index + 1] = values[index + 1], values[index]\nprint(values)', '[1, 4, 2, 5]'],
  ['Filter positive numbers', 'lists', 'values = [-3, 0, 4, 9, -1]\nprint([value for value in values if value > 0])', '[4, 9]'],
  ['Character positions', 'strings', 'word = "code"\nprint(list(enumerate(word)))', "[(0, 'c'), (1, 'o'), (2, 'd'), (3, 'e')]"],
];

// 100 deterministic, self-contained variations built from vetted local examples.
export const problems: Problem[] = Array.from({ length: 100 }, (_, index) => {
  const [title, category, baseCode, output] = examples[index % examples.length];
  const round = Math.floor(index / examples.length) + 1;
  const code = round === 1 ? baseCode : `${baseCode}\n\n# Practice run ${round}: repeat the result above.`;
  return { id: `py-${String(index + 1).padStart(3, '0')}`, title: round === 1 ? title : `${title} — practice ${round}`, category, description: `Practice ${category}: ${title.toLowerCase()}.`, code, expectedOutput: output, timeoutMs: 30_000 };
});
