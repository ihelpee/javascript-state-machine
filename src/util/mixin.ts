/**
 * mixin
 * @param target
 * @param sources
 */
export default function mixin(target: any, ...sources: any[]) {
  sources.forEach((source) => {
    for (const key in source) {
      // skip "__proto__": an own property with that name (e.g. from JSON.parse)
      // would otherwise reassign the target's prototype
      if (key !== '__proto__' && Object.prototype.hasOwnProperty.call(source, key)) {
        target[key] = source[key];
      }
    }
  });
  return target;
}