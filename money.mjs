export function balances(ids, costs) {
  const b = Object.fromEntries(ids.map((i) => [i, 0]));
  for (const {
    owner,
    data: { cents, split },
  } of costs) {
    if (
      !ids.includes(owner) ||
      !Number.isSafeInteger(cents) ||
      cents <= 0 ||
      !Array.isArray(split) ||
      !split.length ||
      !split.every((i) => ids.includes(i))
    )
      continue;
    b[owner] += cents;
    split.forEach(
      (id, i) =>
        (b[id] -=
          Math.floor(cents / split.length) +
          (i < cents % split.length ? 1 : 0)),
    );
  }
  return b;
}
