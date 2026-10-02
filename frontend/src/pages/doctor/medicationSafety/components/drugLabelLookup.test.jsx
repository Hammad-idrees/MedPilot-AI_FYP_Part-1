import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("../../../../features/auth/context/AuthContext", () => ({ useAuth: () => ({ token: "t", user: { fullName: "Dr A" } }) }));
vi.mock("../../../../features/medicationSafety/services/medicationSafetyService", () => ({ getDrugLabel: vi.fn() }));

import { getDrugLabel } from "../../../../features/medicationSafety/services/medicationSafetyService";
import { DrugLabelLookup } from "./DrugLabelLookup";

const label = (over = {}) => ({
  drug: "ivermectin",
  found: true,
  genericNames: ["IVERMECTIN"],
  brandNames: ["STROMECTOL"],
  effectiveDate: "2024-03-15",
  url: "https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=0a1b2c3d-1111-2222-3333-444455556666",
  sections: [
    { key: "boxed_warning", title: "Boxed warning", text: "WARNING: serious thing" },
    { key: "drug_interactions", title: "Drug interactions", text: "Warfarin: monitor INR." },
    { key: "contraindications", title: "Contraindications", text: "Hypersensitivity." },
  ],
  disclaimer: "Text from the US FDA-approved drug label. It is reference information, not a safety check.",
  ...over,
});

beforeEach(() => vi.clearAllMocks());

describe("FDA label lookup", () => {
  test("nothing is fetched until the doctor asks", () => {
    render(<DrugLabelLookup drug="ivermectin" />);
    expect(getDrugLabel).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Look up the FDA label for ivermectin" })).toBeInTheDocument();
  });

  test("a click asks for that drug only and shows the label sections, the date, the link and the disclaimer", async () => {
    getDrugLabel.mockResolvedValue(label());
    render(<DrugLabelLookup drug="ivermectin" />);
    fireEvent.click(screen.getByRole("button", { name: /Look up the FDA label/ }));
    expect(getDrugLabel).toHaveBeenCalledWith("t", "ivermectin");

    expect(await screen.findByText("Warfarin: monitor INR.")).toBeInTheDocument();
    expect(screen.getByText("WARNING: serious thing")).toBeInTheDocument();
    expect(screen.getByText(/FDA label for IVERMECTIN \/ STROMECTOL \(revised 2024-03-15\)/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open the full label on DailyMed/ })).toHaveAttribute("href", expect.stringMatching(/^https:\/\/dailymed\.nlm\.nih\.gov\//));
    expect(screen.getByRole("link", { name: /DailyMed/ })).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/not a safety check/)).toBeInTheDocument();
  });

  test("label text is shown as text, never as markup", async () => {
    getDrugLabel.mockResolvedValue(label({ sections: [{ key: "drug_interactions", title: "Drug interactions", text: '<img src=x onerror="alert(1)"> <b>bold</b>' }] }));
    const { container } = render(<DrugLabelLookup drug="ivermectin" />);
    fireEvent.click(screen.getByRole("button", { name: /Look up/ }));
    await screen.findByText(/<img src=x/);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
  });

  test("no label found says so, and says that is not safety", async () => {
    getDrugLabel.mockResolvedValue({ drug: "zzz", found: false, sections: [] });
    render(<DrugLabelLookup drug="zzz" />);
    fireEvent.click(screen.getByRole("button", { name: /Look up/ }));
    expect(await screen.findByText(/No FDA label was found for zzz\. That is not a finding of safety/)).toBeInTheDocument();
  });

  test("a failed lookup is an alert that keeps the drug marked as unchecked, and can be retried", async () => {
    getDrugLabel.mockRejectedValueOnce(new Error("The FDA label service could not be reached from the server.")).mockResolvedValueOnce(label());
    render(<DrugLabelLookup drug="ivermectin" />);
    fireEvent.click(screen.getByRole("button", { name: /Look up/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not be reached.*still unchecked/);
    fireEvent.click(screen.getByRole("button", { name: /Look up/ }));
    expect(await screen.findByText("Warfarin: monitor INR.")).toBeInTheDocument();
  });

  test("the button is disabled while the lookup runs, so it cannot be fired twice", async () => {
    let finish;
    getDrugLabel.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<DrugLabelLookup drug="ivermectin" />);
    fireEvent.click(screen.getByRole("button", { name: /Look up/ }));
    expect(screen.getByRole("button", { name: "Looking up…" })).toBeDisabled();
    finish(label());
    await waitFor(() => expect(screen.queryByRole("button", { name: "Looking up…" })).toBeNull());
    expect(getDrugLabel).toHaveBeenCalledTimes(1);
  });

  test("a label with no usual sections tells the doctor to open the full label", async () => {
    getDrugLabel.mockResolvedValue(label({ sections: [] }));
    render(<DrugLabelLookup drug="ivermectin" />);
    fireEvent.click(screen.getByRole("button", { name: /Look up/ }));
    expect(await screen.findByText(/no interaction, contraindication or warning section in the usual place/)).toBeInTheDocument();
  });
});
