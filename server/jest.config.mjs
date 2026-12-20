import { createRequire } from "module";
const require = createRequire(import.meta.url);

export default {
  testEnvironment: "node",
  transform: {
    "^.+\\.js$": [
      "babel-jest",
      {
        presets: [
          "@babel/preset-env",
          {
            targets: { node: "current" },
            modules: false,
          },
          "@babel/preset-typescript",
        ],
      },
    ],
  },
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
};