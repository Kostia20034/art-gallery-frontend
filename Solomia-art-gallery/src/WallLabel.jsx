// The caption under or beside a picture, like the label on a gallery wall.
// Goes inside a link with the "group" class, so the title reacts to hover.
function WallLabel({ title, detail, as: Title = "span", className = "mt-4" }) {
    return (
        <span className={`block ${className}`}>
            <Title className="block text-lg font-medium leading-6 text-white transition-colors group-hover:text-pink-300">{title}</Title>
            <span className="mt-1 block text-sm text-stone-400">{detail}</span>
        </span>
    )
}

export default WallLabel
