// Run with: node codereel/test.js
const { run } = require('./interp.js');
let failed = 0;
function check(name, src, expectOut, expectErr) {
  const r = run(src);
  const out = r.output;
  let ok;
  if (expectErr) ok = !r.ok && r.error.message.includes(expectErr);
  else ok = r.ok && out === expectOut;
  if (!ok) failed++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n   got: ' + JSON.stringify(out) + ' ' + (r.error ? JSON.stringify(r.error) : '') + '\n   want: ' + JSON.stringify(expectOut || expectErr)));
  return r;
}

check('sum loop', `public class Main { public static void main(String[] args) {
  int sum = 0;
  for (int i = 1; i <= 5; i++) { sum += i; }
  System.out.println("Sum = " + sum);
} }`, 'Sum = 15\n');

check('fibonacci recursion', `public class Main {
  static int fib(int n) { if (n <= 1) return n; return fib(n - 1) + fib(n - 2); }
  public static void main(String[] a) { System.out.println(fib(10)); }
}`, '55\n');

check('factorial long', `public class Main {
  static long fact(int n) { return n <= 1 ? 1 : n * fact(n - 1); }
  public static void main(String[] a) { System.out.println(fact(15)); }
}`, '1307674368000\n');

check('bubble sort', `public class Main { public static void main(String[] args) {
  int[] a = {5, 2, 9, 1};
  for (int i = 0; i < a.length - 1; i++)
    for (int j = 0; j < a.length - 1 - i; j++)
      if (a[j] > a[j + 1]) { int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; }
  System.out.println(Arrays.toString(a));
} }`, '[1, 2, 5, 9]\n');

check('fizzbuzz', `public class Main { public static void main(String[] args) {
  for (int i = 1; i <= 15; i++) {
    if (i % 15 == 0) System.out.println("FizzBuzz");
    else if (i % 3 == 0) System.out.println("Fizz");
    else if (i % 5 == 0) System.out.println("Buzz");
    else System.out.println(i);
  }
} }`, '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz\n');

check('int division and double', `int a = 7; int b = 2; double c = a / b; double d = a / 2.0;
System.out.println(c + " " + d + " " + (a % b) + " " + (double) a / b);`, '3.0 3.5 1 3.5\n');

check('while + break + continue', `int i = 0; int s = 0;
while (true) { i++; if (i % 2 == 0) continue; if (i > 9) break; s += i; }
System.out.println(s);`, '25\n');

check('strings', `String s = "hello"; String t = s.toUpperCase() + s.length() + s.charAt(1);
System.out.println(t); for (char c : s.toCharArray()) System.out.print(c + "-"); System.out.println();`, 'HELLO5e\nh-e-l-l-o-\n');

check('printf', `System.out.printf("%d items cost %.2f%n", 3, 4.5);`, '3 items cost 4.50\n');

check('for-each + do-while', `int[] xs = {1, 2, 3}; int t = 0; for (int x : xs) t += x;
int k = 0; do { k++; } while (k < 3); System.out.println(t + " " + k);`, '6 3\n');

check('int overflow wraps', `int x = 2147483647; x = x + 1; System.out.println(x);`, '-2147483648\n');

check('error: array bounds', `int[] a = new int[3]; a[3] = 1;`, null, 'ArrayIndexOutOfBoundsException');
check('error: divide by zero', `int x = 5 / 0;`, null, 'by zero');
check('error: lossy conversion', `int x = 5.5;`, null, 'lossy conversion');
check('error: undefined variable', `System.out.println(y);`, null, "cannot find symbol");
check('error: missing semicolon', `int x = 5\nint y = 6;`, null, "expected ';'");
check('error: infinite loop stops', `while (true) { }`, null, 'infinite loop');
check('error: stack overflow', `static int f(int n) { return f(n + 1); } f(1);`, null, 'StackOverflowError');

const r = run(`int a = 1;\nint b = a + 1;`);
const last = r.steps[r.steps.length - 2];
const ok = r.steps.length === 4 && last.frames[0].vars.map(v => v.name + '=' + v.val).join() === 'a=1,b=2' && last.line === 2;
if (!ok) failed++;
console.log((ok ? 'PASS ' : 'FAIL ') + 'step recording', r.steps.length);

console.log(failed ? '\n' + failed + ' FAILED' : '\nall passed');
process.exit(failed ? 1 : 0);

check('binary search', `public class Main {
  static int search(int[] a, int t) { int lo = 0; int hi = a.length - 1;
    while (lo <= hi) { int mid = (lo + hi) / 2;
      if (a[mid] == t) { return mid; } else if (a[mid] < t) { lo = mid + 1; } else { hi = mid - 1; } }
    return -1; }
  public static void main(String[] args) { int[] a = {2, 5, 8, 12, 16, 23, 38};
    System.out.println(search(a, 23) + " " + search(a, 7)); } }`, '5 -1\n');

