// Values match the Category enum in the API
export const CATEGORIES = [
    { value: "LANDSCAPE", label: "Landscape" },
    { value: "ANIMALS", label: "Animals" },
    { value: "PORTRAIT", label: "Portrait" },
    { value: "ABSTRACT", label: "Abstract" },
    { value: "STILL_LIFE", label: "Still Life" },
    { value: "OTHER", label: "Other" }
]

export const categoryLabel = (value) =>
    CATEGORIES.find(category => category.value === value)?.label ?? value
