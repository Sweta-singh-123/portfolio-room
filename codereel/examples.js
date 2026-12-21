window.EXAMPLES = [
  { name: 'Sum of 1 to 5 (for loop)', code:
`public class Main {
    public static void main(String[] args) {
        int sum = 0;
        for (int i = 1; i <= 5; i++) {
            sum += i;
        }
        System.out.println("Sum = " + sum);
    }
}` },
  { name: 'Fibonacci (recursion)', code:
`public class Main {
    static int fib(int n) {
        if (n <= 1) {
            return n;
        }
        return fib(n - 1) + fib(n - 2);
    }

    public static void main(String[] args) {
        int result = fib(4);
        System.out.println("fib(4) = " + result);
    }
}` },
  { name: 'Bubble sort (arrays)', code:
`public class Main {
    public static void main(String[] args) {
        int[] a = {5, 2, 9, 1};
        for (int i = 0; i < a.length - 1; i++) {
            for (int j = 0; j < a.length - 1 - i; j++) {
                if (a[j] > a[j + 1]) {
                    int t = a[j];
                    a[j] = a[j + 1];
                    a[j + 1] = t;
                }
            }
        }
        System.out.println(Arrays.toString(a));
    }
}` },
  { name: 'FizzBuzz', code:
`public class Main {
    public static void main(String[] args) {
        for (int i = 1; i <= 15; i++) {
            if (i % 15 == 0) {
                System.out.println("FizzBuzz");
            } else if (i % 3 == 0) {
                System.out.println("Fizz");
            } else if (i % 5 == 0) {
                System.out.println("Buzz");
            } else {
                System.out.println(i);
            }
        }
    }
}` },
  { name: 'Factorial (long)', code:
`public class Main {
    static long factorial(int n) {
        if (n <= 1) return 1;
        return n * factorial(n - 1);
    }

    public static void main(String[] args) {
        System.out.println(factorial(10));
    }
}` },
  { name: 'Binary search', code:
`public class Main {
    static int search(int[] a, int target) {
        int lo = 0;
        int hi = a.length - 1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (a[mid] == target) {
                return mid;
            } else if (a[mid] < target) {
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
        return -1;
    }

    public static void main(String[] args) {
        int[] a = {2, 5, 8, 12, 16, 23, 38};
        int idx = search(a, 23);
        System.out.println("23 is at index " + idx);
    }
}` },
  { name: 'Bug: array out of bounds', code:
`public class Main {
    public static void main(String[] args) {
        int[] marks = new int[3];
        for (int i = 0; i <= 3; i++) {
            marks[i] = i * 10;
        }
    }
}` }
];
