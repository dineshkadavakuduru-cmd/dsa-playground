import type { Lesson } from "@/app/_lib/content/schema";

type Algorithm = "bubble" | "selection" | "insertion" | "quick" | "heap" | "counting";
type Languages = Lesson["code"]["languages"];

const bodies: Record<Algorithm, Languages> = {
  bubble: {
    cpp: `  for (int end = static_cast<int>(a.size()) - 1; end > 0; --end) {
    bool changed = false;
    for (int j = 0; j < end; ++j) {
      if (a[j] > a[j + 1]) {
        std::swap(a[j], a[j + 1]);
        changed = true;
      }
    }
    if (!changed) break;
  }`,
    java: `    for (int end = a.length - 1; end > 0; end--) {
      boolean changed = false;
      for (int j = 0; j < end; j++) {
        if (a[j] > a[j + 1]) {
          swap(a, j, j + 1);
          changed = true;
        }
      }
      if (!changed) break;
    }`,
    python: `    for end in range(len(a) - 1, 0, -1):
        changed = False
        for j in range(end):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                changed = True
        if not changed:
            break`,
  },
  selection: {
    cpp: `  for (std::size_t start = 0; start + 1 < a.size(); ++start) {
    auto minimum = start;
    for (auto j = start + 1; j < a.size(); ++j)
      if (a[j] < a[minimum]) minimum = j;
    if (minimum != start) std::swap(a[start], a[minimum]);
  }`,
    java: `    for (int start = 0; start + 1 < a.length; start++) {
      int minimum = start;
      for (int j = start + 1; j < a.length; j++)
        if (a[j] < a[minimum]) minimum = j;
      if (minimum != start) swap(a, start, minimum);
    }`,
    python: `    for start in range(len(a) - 1):
        minimum = start
        for j in range(start + 1, len(a)):
            if a[j] < a[minimum]:
                minimum = j
        if minimum != start:
            a[start], a[minimum] = a[minimum], a[start]`,
  },
  insertion: {
    cpp: `  for (std::size_t i = 1; i < a.size(); ++i) {
    const int key = a[i];
    auto slot = i;
    while (slot > 0 && a[slot - 1] > key) {
      a[slot] = a[slot - 1];
      --slot;
    }
    a[slot] = key;
  }`,
    java: `    for (int i = 1; i < a.length; i++) {
      int key = a[i], slot = i;
      while (slot > 0 && a[slot - 1] > key) {
        a[slot] = a[slot - 1];
        slot--;
      }
      a[slot] = key;
    }`,
    python: `    for i in range(1, len(a)):
        key, slot = a[i], i
        while slot > 0 and a[slot - 1] > key:
            a[slot] = a[slot - 1]
            slot -= 1
        a[slot] = key`,
  },
  quick: {
    cpp: `  std::vector<std::pair<int, int>> ranges{{0, static_cast<int>(a.size()) - 1}};
  while (!ranges.empty()) {
    const auto range = ranges.back();
    ranges.pop_back();
    const int lo = range.first, hi = range.second;
    if (lo >= hi) continue;
    const int pivot = a[hi];
    int boundary = lo;
    for (int j = lo; j < hi; ++j) {
      if (a[j] <= pivot) {
        if (j != boundary) std::swap(a[j], a[boundary]);
        ++boundary;
      }
    }
    if (boundary != hi) std::swap(a[boundary], a[hi]);
    if (boundary + 1 < hi) ranges.push_back({boundary + 1, hi});
    if (lo < boundary - 1) ranges.push_back({lo, boundary - 1});
  }`,
    java: `    Deque<int[]> ranges = new ArrayDeque<>();
    ranges.push(new int[]{0, a.length - 1});
    while (!ranges.isEmpty()) {
      int[] range = ranges.pop();
      int lo = range[0], hi = range[1];
      if (lo >= hi) continue;
      int pivot = a[hi], boundary = lo;
      for (int j = lo; j < hi; j++) {
        if (a[j] <= pivot) {
          if (j != boundary) swap(a, j, boundary);
          boundary++;
        }
      }
      if (boundary != hi) swap(a, boundary, hi);
      if (boundary + 1 < hi) ranges.push(new int[]{boundary + 1, hi});
      if (lo < boundary - 1) ranges.push(new int[]{lo, boundary - 1});
    }`,
    python: `    ranges = [(0, len(a) - 1)]
    while ranges:
        lo, hi = ranges.pop()
        if lo >= hi:
            continue
        pivot, boundary = a[hi], lo
        for j in range(lo, hi):
            if a[j] <= pivot:
                if j != boundary:
                    a[j], a[boundary] = a[boundary], a[j]
                boundary += 1
        if boundary != hi:
            a[boundary], a[hi] = a[hi], a[boundary]
        if boundary + 1 < hi:
            ranges.append((boundary + 1, hi))
        if lo < boundary - 1:
            ranges.append((lo, boundary - 1))`,
  },
  heap: {
    cpp: `  auto sift = [&a](int root, int end) {
    while (2 * root + 1 < end) {
      int left = 2 * root + 1, right = left + 1, largest = root;
      if (a[left] > a[largest]) largest = left;
      if (right < end && a[right] > a[largest]) largest = right;
      if (largest == root) break;
      std::swap(a[root], a[largest]);
      root = largest;
    }
  };
  const int n = static_cast<int>(a.size());
  for (int root = n / 2 - 1; root >= 0; --root) sift(root, n);
  for (int end = n - 1; end > 0; --end) {
    std::swap(a[0], a[end]);
    sift(0, end);
  }`,
    java: `    int n = a.length;
    for (int root = n / 2 - 1; root >= 0; root--) sift(a, root, n);
    for (int end = n - 1; end > 0; end--) {
      swap(a, 0, end);
      sift(a, 0, end);
    }
  }
  static void sift(int[] a, int root, int end) {
    while (2 * root + 1 < end) {
      int left = 2 * root + 1, right = left + 1, largest = root;
      if (a[left] > a[largest]) largest = left;
      if (right < end && a[right] > a[largest]) largest = right;
      if (largest == root) break;
      swap(a, root, largest);
      root = largest;
    }`,
    python: `    def sift(root, end):
        while 2 * root + 1 < end:
            left = 2 * root + 1
            right, largest = left + 1, root
            if a[left] > a[largest]:
                largest = left
            if right < end and a[right] > a[largest]:
                largest = right
            if largest == root:
                break
            a[root], a[largest] = a[largest], a[root]
            root = largest
    for root in range(len(a) // 2 - 1, -1, -1):
        sift(root, len(a))
    for end in range(len(a) - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift(0, end)`,
  },
  counting: {
    cpp: `  if (a.empty()) return;
  int low = a[0], high = low;
  for (int key : a) { low = std::min(low, key); high = std::max(high, key); }
  const long long range = static_cast<long long>(high) - low + 1;
  if (range > 16) throw std::invalid_argument("key range exceeds this example's cap");
  std::vector<int> count(range), output(a.size());
  for (int key : a) ++count[key - low];
  for (std::size_t b = 1; b < count.size(); ++b) count[b] += count[b - 1];
  for (std::size_t i = a.size(); i > 0; --i) {
    int key = a[i - 1];
    output[--count[key - low]] = key;
  }
  a.swap(output);`,
    java: `    if (a.length == 0) return a;
    int low = a[0], high = low;
    for (int key : a) { low = Math.min(low, key); high = Math.max(high, key); }
    long range = (long) high - low + 1;
    if (range > 16) throw new IllegalArgumentException("key range exceeds this example's cap");
    int[] count = new int[(int) range], output = new int[a.length];
    for (int key : a) ++count[key - low];
    for (int b = 1; b < count.length; b++) count[b] += count[b - 1];
    for (int i = a.length - 1; i >= 0; i--) {
      int key = a[i];
      output[--count[key - low]] = key;
    }
    return output;`,
    python: `    if not a:
        return a
    low = high = a[0]
    for key in a:
        low, high = min(low, key), max(high, key)
    span = high - low + 1
    if span > 16:
        raise ValueError("key range exceeds this example's cap")
    count, output = [0] * span, [0] * len(a)
    for key in a:
        count[key - low] += 1
    for b in range(1, span):
        count[b] += count[b - 1]
    for key in reversed(a):
        count[key - low] -= 1
        output[count[key - low]] = key
    return output`,
  },
};

export function sortExamples(algorithm: Algorithm): Languages {
  const body = bodies[algorithm];
  const counting = algorithm === "counting";
  return {
    cpp: `#include <algorithm>
#include <cassert>
#include <stdexcept>
#include <utility>
#include <vector>
void sortKeys(std::vector<int>& a) {
${body.cpp}
}
int main() {
  std::vector<int> input{4, 1, 3, 1, 2}, expected{1, 1, 2, 3, 4};
  sortKeys(input);
  assert(input == expected);
  input.clear();
  sortKeys(input);
  assert(input.empty());
}`,
    java: `import java.util.ArrayDeque;
import java.util.Arrays;
import java.util.Deque;
public class Main {
  static ${counting ? "int[]" : "void"} sortKeys(int[] a) {
${body.java}
  }
  static void swap(int[] a, int i, int j) {
    int held = a[i];
    a[i] = a[j];
    a[j] = held;
  }
  public static void main(String[] args) {
    int[] input = {4, 1, 3, 1, 2}, empty = {};
    ${counting ? "input = " : ""}sortKeys(input);
    ${counting ? "empty = " : ""}sortKeys(empty);
    if (!Arrays.equals(input, new int[]{1, 1, 2, 3, 4}) || empty.length != 0) throw new AssertionError();
  }
}`,
    python: `def sort_keys(a):
${body.python}
${counting ? "" : "    return a\n"}
assert sort_keys([4, 1, 3, 1, 2]) == [1, 1, 2, 3, 4]
assert sort_keys([]) == []`,
  };
}
