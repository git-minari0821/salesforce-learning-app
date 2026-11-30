import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CertificationPortal,
  type CertificationPortalItem,
} from "./certification-portal";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/ui/toast", () => ({ useToast: () => vi.fn() }));

afterEach(cleanup);

const cert = (
  overrides: Partial<CertificationPortalItem> &
    Pick<CertificationPortalItem, "id" | "name" | "category" | "vendorSlug">,
): CertificationPortalItem => ({
  japaneseName: null,
  slug: overrides.id,
  description: null,
  vendorName: overrides.vendorSlug,
  vendorSortOrder: 10,
  officialUrl: null,
  trailheadUrl: null,
  releaseName: null,
  updateMemo: null,
  showUpdateBadge: false,
  outlineVerifiedAt: null,
  isPublished: true,
  mockExamEnabled: true,
  updatedAt: "2026-11-30T00:00:00.000Z",
  publishedQuestionCount: 60,
  answeredQuestionCount: 0,
  examQuestionCount: 60,
  examDurationMinutes: 90,
  passingScorePercent: 70,
  difficultyLevel: 1,
  recommendedStudyHoursMin: null,
  recommendedStudyHoursMax: null,
  prerequisiteText: null,
  categoryCount: 4,
  ...overrides,
});

const items = [
  ...[
    "Associate",
    "Administrator",
    "Developer",
    "Architect",
    "Consultant",
    "Marketing",
  ].map((category) =>
    cert({
      id: `sf-${category}`,
      name: `Salesforce Certified ${category}`,
      category,
      vendorSlug: "salesforce",
      vendorName: "Salesforce",
    }),
  ),
  cert({
    id: "aws-clf",
    name: "AWS Certified Cloud Practitioner (CLF-C02)",
    japaneseName: "AWS 認定 クラウドプラクティショナー（CLF-C02）",
    category: "Foundational",
    vendorSlug: "aws",
    vendorName: "AWS",
    vendorSortOrder: 20,
  }),
];

function renderPortal() {
  render(<CertificationPortal items={items} mode="learning" isAuthenticated />);
  return screen.getByTestId("portal-filter-panel");
}

describe("certification portal filter panel", () => {
  it("stacks search, vendor and category rows instead of an auto-width column", () => {
    const panel = renderPortal();
    // 横2列（右列 auto 幅）だとカテゴリ数で検索欄の幅が変わる
    expect(panel.className).not.toMatch(/grid-cols/);
    const rows = panel.querySelectorAll(".h-14.flex-nowrap.overflow-x-auto");
    expect(rows).toHaveLength(2);
  });

  it("keeps the same search box and vendor row when the vendor changes", () => {
    const panel = renderPortal();
    const search = within(panel).getByRole("textbox");
    const vendorRow = within(panel).getByRole("button", { name: "AWS" })
      .parentElement as HTMLElement;
    const categoryRow = within(panel).getByRole("button", {
      name: "Marketing",
    }).parentElement as HTMLElement;

    fireEvent.click(within(panel).getByRole("button", { name: "AWS" }));

    expect(within(panel).getByRole("textbox")).toBe(search);
    expect(
      within(panel).getByRole("button", { name: "AWS" }).parentElement,
    ).toBe(vendorRow);
    // カテゴリ行は同じ要素のまま中身だけが変わる（固定高さ・1行）
    const foundational = within(panel).getByRole("button", {
      name: "Foundational",
    });
    expect(foundational.parentElement).toBe(categoryRow);
    expect(
      within(panel).queryByRole("button", { name: "Marketing" }),
    ).not.toBeInTheDocument();
  });

  it("finds a certification by its Japanese name", () => {
    const panel = renderPortal();
    fireEvent.change(within(panel).getByRole("textbox"), {
      target: { value: "クラウドプラクティショナー" },
    });
    expect(
      screen.getAllByText(/クラウドプラクティショナー/).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByText("Salesforce Certified Administrator"),
    ).not.toBeInTheDocument();
  });
});
