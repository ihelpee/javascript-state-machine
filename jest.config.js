// Prumo mutation engine contract: when PRUMO_MUTATION_TESTS is set (comma-separated
// list of test file paths selected for a mutant), run only those tests. Without this,
// every mutant re-runs the whole suite and times out (2s per-mutant budget).
//
// Mutation mode also remaps the black-box oracle imports (dist/cjs) to src/ via
// moduleNameMapper: the engine mutates src/ in a shadow copy while keeping the
// committed dist/, so oracles must exercise src/ to see the mutant. Outside
// mutation runs the oracles keep testing the built artifact (oracle-no-src).
const mutationTests = process.env.PRUMO_MUTATION_TESTS;

if (mutationTests) {
  const selected = mutationTests.split(',').map((t) => t.trim()).filter(Boolean);
  // Escape regex-special chars and anchor to each selected path exactly.
  const pattern = selected
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    testPathIgnorePatterns: ['/node_modules/', 'test/types/'],
    testRegex: `(${pattern})$`,
    moduleNameMapper: {
      '^\\.\\./\\.\\./dist/cjs/index\\.js$': '<rootDir>/src/index.ts',
    },
    verbose: false
  };
} else {
  module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    testRegex: "(/tests/.*|\\.(test|spec))\\.(ts|tsx|js)$",
    testPathIgnorePatterns: ['/node_modules/', 'test/types/', '\\.prumo/oracle'],
    verbose: false
  };
}