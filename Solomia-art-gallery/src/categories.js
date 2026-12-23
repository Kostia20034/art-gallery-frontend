// The kinds of art visitors can filter by. "value" is the name the server uses
// (it must match the Category list in the API); "label" is what people see.
export const CATEGORIES = [
    { value: "LANDSCAPE", label: "Landscape" },
    { value: "ANIMALS", label: "Animals" },
    { value: "PORTRAIT", label: "Portrait" },
    { value: "ABSTRACT", label: "Abstract" },
    { value: "STILL_LIFE", label: "Still Life" },
    { value: "OTHER", label: "Other" }
]

// STILL_LIFE → "Still Life"
export const categoryLabel = (value) =>
    CATEGORIES.find(category => category.value === value)?.label ?? value
