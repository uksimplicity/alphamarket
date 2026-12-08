type Document = { label: string; url: string };

const required = [
  { label: "Means of identification", types: ["national_id", "identity", "id_card"] },
  { label: "Driver’s licence", types: ["drivers_license", "driver_license", "license", "licence"] },
  { label: "Vehicle photo", types: ["vehicle_photo"] },
];

export function driverDocumentChecklist(documents: Document[]) {
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return required.map(item => ({
    label: item.label,
    document: documents.find(document => item.types.includes(normalize(document.label))),
  }));
}
