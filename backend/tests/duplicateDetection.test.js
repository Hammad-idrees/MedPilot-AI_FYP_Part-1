const { nameSimilarity, duplicateReason, findPotentialDuplicates } = require("../utils/duplicateDetection");

const existing = {
  id: 1,
  fullName: "Muhammad Ali Khan",
  dateOfBirth: new Date("1990-05-01"),
  phoneNumber: "0300-1234567",
  cnic: "35202-1234567-1",
};

describe("nameSimilarity", () => {
  test("ignores case, punctuation and word order", () => {
    expect(nameSimilarity("Khan, Muhammad Ali", "muhammad ali khan")).toBe(1);
  });

  test("tolerates a typo", () => {
    expect(nameSimilarity("Muhamad Ali Khan", "Muhammad Ali Khan")).toBeGreaterThan(0.9);
  });

  test("scores unrelated names low", () => {
    expect(nameSimilarity("Sara Ahmed", "Muhammad Ali Khan")).toBeLessThan(0.4);
  });

  test("returns 0 for an empty name", () => {
    expect(nameSimilarity("", "Sara")).toBe(0);
  });
});

describe("duplicateReason", () => {
  test("flags same name and date of birth", () => {
    const incoming = { ...existing, fullName: "muhammad ali khan", phoneNumber: "0311-0000000" };
    expect(duplicateReason(incoming, existing)).toBe("Same name and date of birth");
  });

  test("flags same phone with a similar name", () => {
    const incoming = { fullName: "Mohammad Ali Khan", dateOfBirth: new Date("1985-01-01"), phoneNumber: "03001234567" };
    expect(duplicateReason(incoming, existing)).toBe("Same phone number and similar name");
  });

  test("does not flag twins-style matches: same DOB, different name", () => {
    const incoming = { ...existing, fullName: "Hamza Raza", phoneNumber: "0322-9999999" };
    expect(duplicateReason(incoming, existing)).toBeNull();
  });

  test("does not flag a shared family phone with a different name", () => {
    const incoming = { fullName: "Ayesha Bibi", dateOfBirth: new Date("1970-02-02"), phoneNumber: "0300-1234567" };
    expect(duplicateReason(incoming, existing)).toBeNull();
  });

  test("ignores very short phone numbers", () => {
    const short = { ...existing, phoneNumber: "123" };
    const incoming = { fullName: "Muhammad Ali Khan", dateOfBirth: new Date("1960-01-01"), phoneNumber: "123" };
    expect(duplicateReason(incoming, short)).toBeNull();
  });
});

describe("findPotentialDuplicates", () => {
  test("returns matches with their reason and skips non-matches", () => {
    const incoming = { fullName: "Muhammad Ali Khan", dateOfBirth: new Date("1990-05-01"), phoneNumber: "0300-1234567" };
    const other = { id: 2, fullName: "Zara Noor", dateOfBirth: new Date("1990-05-01"), phoneNumber: "0300-0000000", cnic: "x" };
    const result = findPotentialDuplicates(incoming, [existing, other]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 1, reason: "Same name and date of birth" });
  });
});
