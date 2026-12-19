import { useState } from "react";
import { download } from "./vector";
const steps = [
  "Notebook opened",
  "Blue line visible",
  "Orange curve visible",
  "Lasso moved line",
  "Eraser edited ink",
  "Edits survived reopening",
];
export function DeviceCheck() {
  const [values, change] = useState<Record<string, string>>({});
  return (
    <details>
      <summary>Goodnotes test log</summary>
      <p>
        Open the{" "}
        <a href="./InkFlow-Test-2.goodnotes" download>
          experimental test notebook
        </a>{" "}
        as a new document. Look for a blue line starting 32 mm from the left and
        42 mm from the top and an orange curve on the right. Lasso, move, erase,
        then close and reopen.
      </p>
      {["Goodnotes version", "iPadOS version"].map((k) => (
        <label key={k}>
          {k}
          <input
            maxLength={70}
            value={values[k] || ""}
            onChange={(e) => change({ ...values, [k]: e.target.value })}
          />
        </label>
      ))}
      {steps.map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={!!values[k]}
            onChange={(e) =>
              change({ ...values, [k]: e.target.checked ? "passed" : "" })
            }
          />
          {k}
        </label>
      ))}
      <button
        onClick={() =>
          download(
            new File(
              [
                JSON.stringify(
                  {
                    date: new Date(),
                    probe: "InkFlow schema 35",
                    results: values,
                  },
                  null,
                  2,
                ),
              ],
              "InkFlow-test.json",
              { type: "application/json" },
            ),
          )
        }
      >
        Download results before closing
      </button>
    </details>
  );
}
