export const pascal = (id: string) => id.replace(/(^|-)([a-z0-9])/g, (_, __, c: string) => c.toUpperCase())
export const camel = (id: string) => pascal(id).replace(/^./, (c) => c.toLowerCase())
