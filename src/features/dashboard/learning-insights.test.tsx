import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  groupCertificationOptions,
  LearningInsights,
} from "./learning-insights";

afterEach(cleanup);

const insight = (
  id: string,
  name: string,
  vendorName: string,
  examReadyScore = 50,
) => ({
  id,
  name,
  vendorName,
  examReadyScore,
  recommendation: {
    reason: `${name}の理由`,
    href: "/practice",
    action: "演習",
  },
  masteryCounts: { mastered: 1, learning: 1, reviewRequired: 1, unlearned: 1 },
  categoryAccuracy: [],
});

const certifications = [
  insight("sf-admin", "Salesforce Certified Administrator", "Salesforce"),
  insight("sf-dev", "Salesforce Certified Platform Developer I", "Salesforce"),
  insight("aws-clf", "AWS Certified Cloud Practitioner (CLF-C02)", "AWS", 95),
];

describe("dashboard certification switcher", () => {
  it("groups options by vendor and keeps the original order", () => {
    expect(groupCertificationOptions(certifications)).toEqual([
      {
        vendorName: "Salesforce",
        options: [
          { id: "sf-admin", label: "Administrator" },
          { id: "sf-dev", label: "Developer I" },
        ],
      },
      {
        vendorName: "AWS",
        options: [
          {
            id: "aws-clf",
            label: "AWS Certified Cloud Practitioner (CLF-C02)",
          },
        ],
      },
    ]);
  });

  it("renders a single select instead of a wrapping tab list", () => {
    render(
      <LearningInsights
        certifications={certifications}
        calendar={[]}
        defaultCertificationId="sf-admin"
      />,
    );
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    const select = screen.getByRole("combobox", { name: "表示する資格" });
    expect(select).toHaveValue("sf-admin");
    expect(screen.getByText("学習推奨")).toBeInTheDocument();
    expect(screen.getAllByRole("option")).toHaveLength(3);

    fireEvent.change(select, { target: { value: "aws-clf" } });
    expect(select).toHaveValue("aws-clf");
    expect(screen.queryByText("学習推奨")).not.toBeInTheDocument();
  });
});
