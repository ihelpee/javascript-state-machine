module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testRegex: "(/tests/.*|\\.(test|spec))\\.(ts|tsx|js)$",
  testPathIgnorePatterns: ['/node_modules/', 'test/types/'],
  verbose: false
};
