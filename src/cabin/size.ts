/** Records in a row, and rows. */
export const [ACROSS, DOWN] = [4, 2]
/** Screen pixels for one game pixel, always a whole number: as large as the whole room allows, menu above it included. */
export const steps = (w: number, h: number) => Math.max(2, Math.min(6, Math.floor(Math.min(w / 206, h / 192))))
