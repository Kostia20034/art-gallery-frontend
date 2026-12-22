// The few icons the site needs, drawn from Lucide (lucide.dev, ISC licence)
const Icon = ({ children }) => (
    <svg
        aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none"
        stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"
    >
        {children}
    </svg>
)

export const ArrowLeft = () => <Icon><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></Icon>
export const ArrowRight = () => <Icon><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></Icon>
export const Close = () => <Icon><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>
