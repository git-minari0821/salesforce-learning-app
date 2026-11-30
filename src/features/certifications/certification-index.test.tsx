import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  CertificationIndex,
  type CertificationIndexItem,
} from "./certification-index";

afterEach(cleanup);

/** 第1期（約50資格）を想定したフィクスチャ。ベンダー・カテゴリの構成は本番に近づけている。 */
const PHASE1_SHAPE: {
  slug: string;
  name: string;
  sortOrder: number;
  categories: [string, number][];
}[] = [
  {
    slug: "salesforce",
    name: "Salesforce",
    sortOrder: 10,
    categories: [
      ["Associate", 2],
      ["Administrator", 3],
      ["Developer", 3],
      ["Architect", 4],
      ["Consultant", 5],
      ["Marketing", 3],
      ["Designer", 1],
    ],
  },
  {
    slug: "aws",
    name: "AWS",
    sortOrder: 20,
    categories: [
      ["Foundational", 2],
      ["Associate", 4],
      ["Professional", 2],
      ["Specialty", 3],
    ],
  },
  {
    slug: "azure",
    name: "Microsoft Azure",
    sortOrder: 30,
    categories: [
      ["Fundamentals", 3],
      ["Associate", 4],
      ["Expert", 1],
    ],
  },
  {
    slug: "google-cloud",
    name: "Google Cloud",
    sortOrder: 40,
    categories: [
      ["Foundational", 2],
      ["Associate", 1],
      ["Professional", 4],
    ],
  },
  {
    slug: "outsystems",
    name: "OutSystems",
    sortOrder: 50,
    categories: [["Associate", 2]],
  },
];

function buildPhase1Fixture(): CertificationIndexItem[] {
  return PHASE1_SHAPE.flatMap((vendor) =>
    vendor.categories.flatMap(([category, count]) =>
      Array.from({ length: count }, (_, index) => {
        const id = `${vendor.slug}-${category}-${index + 1}`.toLowerCase();
        // 各ベンダー最後の1件は Coming Soon（0問・未公開）
        return {
          id,
          name: `${vendor.name} Certified ${category} ${index + 1}`,
          japaneseName: `${vendor.name} 認定 ${category} ${index + 1}（日本語）`,
          slug: id,
          category,
          vendorSlug: vendor.slug,
          vendorName: vendor.name,
          vendorSortOrder: vendor.sortOrder,
          isPublished: true,
          publishedQuestionCount: 60,
          answeredQuestionCount: 15,
        };
      }),
    ),
  );
}

const fixture = (() => {
  const items = buildPhase1Fixture();
  const lastIndexByVendor = new Map<string, number>();
  items.forEach((item, index) => lastIndexByVendor.set(item.vendorSlug, index));
  return items.map((item, index) =>
    [...lastIndexByVendor.values()].includes(index)
      ? {
          ...item,
          isPublished: false,
          publishedQuestionCount: 0,
          answeredQuestionCount: 0,
        }
      : item,
  );
})();

describe("certification index with ~50 certifications", () => {
  it("uses a phase-1 sized fixture", () => {
    expect(fixture.length).toBeGreaterThanOrEqual(48);
    expect(fixture.length).toBeLessThanOrEqual(55);
  });

  it("renders every certification once as a compact row", () => {
    render(<CertificationIndex items={fixture} isAuthenticated />);
    const rows = screen.getAllByTestId("certification-row");
    expect(rows).toHaveLength(fixture.length);
    expect(screen.getByText(`${fixture.length}資格を表示中`)).toBeVisible();
  });

  it("shows vendor headings with counts and category sub-headings", () => {
    render(<CertificationIndex items={fixture} isAuthenticated />);
    const vendorHeadings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(vendorHeadings).toEqual(
      PHASE1_SHAPE.map(
        (vendor) =>
          `${vendor.name}${vendor.categories.reduce((sum, [, count]) => sum + count, 0)}資格`,
      ),
    );
    const aws = screen
      .getAllByTestId("vendor-group")
      .find((group) => within(group).queryByRole("heading", { name: /^AWS/ }));
    expect(
      within(aws as HTMLElement)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.firstChild?.textContent),
    ).toEqual(["Foundational", "Associate", "Professional", "Specialty"]);
  });

  it("keeps rows to name, count, plan, status and progress", () => {
    render(<CertificationIndex items={fixture} isAuthenticated />);
    const [first] = screen.getAllByTestId("certification-row");
    const row = within(first);
    expect(row.getByText("Salesforce Certified Associate 1")).toBeVisible();
    expect(
      row.getByText("Salesforce 認定 Associate 1（日本語）"),
    ).toBeVisible();
    expect(row.getByText("60問")).toBeVisible();
    expect(row.getByText(/^(Free|Pro)予定$/)).toBeVisible();
    expect(row.getByText("公開中")).toBeVisible();
    expect(row.getByText("25%")).toBeVisible();
    // 説明・難易度・学習時間・学習ボタンは一覧に出さない（詳細ページにある）
    for (const label of ["演習", "復習", "不正解", "模試"])
      expect(
        screen.queryByRole("button", { name: label }),
      ).not.toBeInTheDocument();
    expect(screen.queryByText(/★/)).not.toBeInTheDocument();
    expect(screen.queryByText("推奨学習時間")).not.toBeInTheDocument();
    expect(row.getByRole("link")).toHaveAttribute(
      "href",
      `/certifications/${fixture[0].id}`,
    );
  });

  it("leads with the Japanese name and puts meta on a muted second line", () => {
    render(<CertificationIndex items={fixture} isAuthenticated />);
    const [first] = screen.getAllByTestId("certification-row");
    const title = first.querySelector('[data-row-section="title"]');
    const english = first.querySelector('[data-row-section="english"]');
    const meta = first.querySelector('[data-row-section="meta"]');
    expect(title).toHaveTextContent("Salesforce 認定 Associate 1（日本語）");
    expect(english).toHaveTextContent("Salesforce Certified Associate 1");
    expect(english?.className).toMatch(/text-xs/);
    // 問題数・プラン・公開状態・進捗は名前の下の1行にまとめる
    expect(meta?.className).toMatch(/text-xs/);
    expect(meta).toHaveTextContent(/60問.*(Free|Pro)予定.*公開中.*25%/);
    expect(
      (title as Node).compareDocumentPosition(meta as Node) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("falls back to the English name as the title without a Japanese name", () => {
    render(
      <CertificationIndex
        items={[{ ...fixture[0], japaneseName: null }]}
        isAuthenticated={false}
      />,
    );
    const row = screen.getByTestId("certification-row");
    expect(row.querySelector('[data-row-section="title"]')).toHaveTextContent(
      "Salesforce Certified Associate 1",
    );
    expect(row.querySelector('[data-row-section="english"]')).toBeNull();
  });

  it("lists Coming Soon certifications without a dead detail link", () => {
    render(<CertificationIndex items={fixture} isAuthenticated />);
    const comingSoon = screen
      .getAllByTestId("certification-row")
      .filter((row) => within(row).queryByText("Coming Soon"));
    expect(comingSoon).toHaveLength(PHASE1_SHAPE.length);
    for (const row of comingSoon)
      expect(within(row).queryByRole("link")).not.toBeInTheDocument();
  });

  it("hides learning progress for guests", () => {
    render(<CertificationIndex items={fixture} isAuthenticated={false} />);
    expect(screen.queryAllByRole("progressbar")).toHaveLength(0);
    expect(screen.getAllByTestId("certification-row")).toHaveLength(
      fixture.length,
    );
  });

  it("filters by vendor and category without replacing the filter panel", () => {
    render(<CertificationIndex items={fixture} isAuthenticated />);
    const panel = screen.getByTestId("portal-filter-panel");
    const search = within(panel).getByRole("textbox");
    fireEvent.click(within(panel).getByRole("button", { name: "AWS" }));
    expect(within(panel).getByRole("textbox")).toBe(search);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
    expect(screen.getAllByTestId("certification-row")).toHaveLength(11);
    fireEvent.click(within(panel).getByRole("button", { name: "Specialty" }));
    expect(screen.getAllByTestId("certification-row")).toHaveLength(3);
  });

  it("matches Japanese names in search", () => {
    render(
      <CertificationIndex
        items={[
          ...fixture,
          {
            ...fixture[0],
            id: "aws-clf",
            slug: "aws-certified-cloud-practitioner",
            name: "AWS Certified Cloud Practitioner (CLF-C02)",
            japaneseName: "AWS 認定 クラウドプラクティショナー（CLF-C02）",
            category: "Foundational",
            vendorSlug: "aws",
            vendorName: "AWS",
            vendorSortOrder: 20,
          },
        ]}
        isAuthenticated
      />,
    );
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "くらうどぷらくてぃしょなー" },
    });
    const rows = screen.getAllByTestId("certification-row");
    expect(rows).toHaveLength(1);
    expect(within(rows[0]).getByText("Free予定")).toBeVisible();
  });

  it("shows the empty state when nothing matches", () => {
    render(<CertificationIndex items={fixture} isAuthenticated />);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "存在しない資格" },
    });
    expect(screen.getByText("条件に一致する資格がありません")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "検索条件をクリア" }));
    expect(screen.getAllByTestId("certification-row")).toHaveLength(
      fixture.length,
    );
  });
});
