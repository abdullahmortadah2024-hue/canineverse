import manifestJson from "../../../public/breeds/manifest.json";

export interface BreedImageAttribution {
  localPath: string;
  commonsPage: string;
  license: string;
  attribution?: string;
}

const MANIFEST = manifestJson as Record<string, BreedImageAttribution>;

export const MIDDLE_EAST_HERITAGE_BREEDS = new Set(["saluki", "canaan-dog", "anatolian-shepherd"]);

const EXPLICIT_OFFICIAL_LINKS: Record<string, Array<{ label: string; url: string }>> = {
  saluki: [
    { label: "FCI Standard #269 (Saluki)", url: "https://www.fci.be/en/nomenclature/SALUKI-269.html" },
    { label: "AKC Saluki", url: "https://www.akc.org/dog-breeds/saluki/" }
  ],
  "canaan-dog": [
    { label: "FCI Standard #273 (Canaan Dog)", url: "https://www.fci.be/en/nomenclature/CANAAN-DOG-273.html" },
    { label: "AKC Canaan Dog", url: "https://www.akc.org/dog-breeds/canaan-dog/" }
  ],
  "anatolian-shepherd": [
    { label: "FCI Standard #331 (Kangal Shepherd Dog PDF)", url: "https://www.fci.be/Nomenclature/Standards/331g02-en.pdf" },
    { label: "FCI Kangal Shepherd Dog (#331)", url: "https://www.fci.be/en/nomenclature/KANGAL-SHEPHERD-DOG-331.html" },
    { label: "AKC Anatolian Shepherd Dog", url: "https://www.akc.org/dog-breeds/anatolian-shepherd-dog/" }
  ],
  "golden-retriever": [
    { label: "FCI Standard #111 (Golden Retriever)", url: "https://www.fci.be/en/nomenclature/GOLDEN-RETRIEVER-111.html" },
    { label: "AKC Golden Retriever", url: "https://www.akc.org/dog-breeds/golden-retriever/" }
  ],
  "german-shepherd": [
    { label: "FCI Standard #166 (German Shepherd)", url: "https://www.fci.be/en/nomenclature/GERMAN-SHEPHERD-DOG-166.html" },
    { label: "AKC German Shepherd", url: "https://www.akc.org/dog-breeds/german-shepherd-dog/" }
  ],
  "pembroke-corgi": [
    { label: "FCI Standard #39 (Pembroke Welsh Corgi)", url: "https://www.fci.be/en/nomenclature/WELSH-CORGI-PEMBROKE-39.html" },
    { label: "AKC Pembroke Welsh Corgi", url: "https://www.akc.org/dog-breeds/pembroke-welsh-corgi/" }
  ],
  greyhound: [
    { label: "FCI Standard #158 (Greyhound)", url: "https://www.fci.be/en/nomenclature/GREYHOUND-158.html" },
    { label: "AKC Greyhound", url: "https://www.akc.org/dog-breeds/greyhound/" }
  ],
  "goldendoodle-mix": [
    { label: "Goldendoodle Breed Reference (Wikipedia)", url: "https://en.wikipedia.org/wiki/Goldendoodle" }
  ]
};

export function getBreedAttribution(id: string, nameEn: string, sources: string[]) {
  const imgMeta = MANIFEST[id];
  const explicitLinks = EXPLICIT_OFFICIAL_LINKS[id];
  const generatedLinks =
    explicitLinks ||
    sources.map((s) => {
      if (s.toUpperCase().includes("FCI")) {
        return { label: s, url: "https://www.fci.be/en/Nomenclature/" };
      }
      if (s.toUpperCase().includes("AKC")) {
        return { label: s, url: `https://www.akc.org/dog-breeds/${encodeURIComponent(id)}/` };
      }
      return { label: s, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(nameEn.replace(/\s+/g, "_"))}` };
    });

  return {
    isMiddleEastHeritage: MIDDLE_EAST_HERITAGE_BREEDS.has(id),
    imageSourceUrl: imgMeta?.commonsPage || `https://en.wikipedia.org/wiki/${encodeURIComponent(nameEn.replace(/\s+/g, "_"))}`,
    imageLicense: imgMeta?.license || "Wikimedia Commons Open License",
    imageAttribution: imgMeta?.attribution || "Wikimedia Commons Contributor",
    officialLinks: generatedLinks
  };
}
