type FaceDownCardsProps = {
  count: number
}

/** Renders the opponent's hand as face-down backs — only the count is known. */
export function FaceDownCards({ count }: FaceDownCardsProps) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="w-14 h-20 md:w-20 md:h-28 rounded-md bg-linear-to-tr from-zinc-700 to-zinc-900 border border-zinc-600 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="w-6 h-6 md:w-8 md:h-8 rounded-full border-2 border-zinc-500 opacity-60" />
        </div>
      ))}
    </>
  )
}
