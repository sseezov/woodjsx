/** A single value for replaceChildren. Use a fragment for multiple siblings. */
export type Content = Node | string | number | boolean
export type Container = string | Element
export type Child = Content | null | undefined
type Awaitable<T> = T | PromiseLike<T>

type Attribute = string | number | boolean | null | undefined
type DataKeys<T> = {
  [K in keyof T]-?: T[K] extends Function ? never : K
}[keyof T]
type AttributeName<T> = Exclude<Extract<DataKeys<T>, string>, `on${string}` | 'children' | 'className' | 'htmlFor'>
  | 'class' | 'for' | 'role' | 'tabindex' | 'readonly' | 'autofocus' | 'autocomplete'
  | 'maxlength' | 'minlength' | 'colspan' | 'rowspan' | 'contenteditable' | 'charset'
  | 'd' | 'fill' | 'stroke' | 'viewBox' | 'xmlns' | 'transform'
  | `${string}-${string}`
export type DOMProps<T extends Element = Element> = Partial<Record<AttributeName<T>, Attribute>> & {
  children?: Child | readonly (Child | readonly Child[])[]
  onMount?: (element: T) => void
  onClick?: (event: MouseEvent) => void
  onSubmit?: (event: SubmitEvent) => void
  onChange?: (event: Event) => void
  onInput?: (event: Event) => void
  onMouseEnter?: (event: MouseEvent) => void
  onMouseLeave?: (event: MouseEvent) => void
  onContextMenu?: (event: MouseEvent) => void
}

type SvgTag = 'svg' | 'path' | 'circle' | 'rect' | 'line' | 'g' | 'defs' | 'use'
  | 'text' | 'tspan' | 'ellipse' | 'polygon' | 'polyline'
type Tags = HTMLElementTagNameMap & Pick<SVGElementTagNameMap, SvgTag>
type PropsForTags = { [K in keyof Tags]: DOMProps<Tags[K]> }

export const Fragment: 'Fragment'
export function h(tag: typeof Fragment, props: null, ...children: (Child | readonly Child[])[]): DocumentFragment
export function h<K extends keyof Tags>(tag: K, props: DOMProps<Tags[K]> | null, ...children: (Child | readonly Child[])[]): Tags[K]
export function h(tag: string, props: DOMProps | null, ...children: (Child | readonly Child[])[]): Element
export function h<P, R>(component: (props: P & { children: Child[] }) => R, props: P, ...children: (Child | readonly Child[])[]): R

/** Scoped to the classic JSX factory. */
export namespace h {
  namespace JSX {
    type Element = Node
    type ElementType = keyof IntrinsicElements | ((props: any) => Content | RouteDefinition | void)
    interface ElementChildrenAttribute { children: {} }
    interface IntrinsicElements extends PropsForTags {
      [customElement: `${string}-${string}`]: DOMProps<HTMLElement>
    }
  }
}

/** Replaces children synchronously. Throws for a missing container or a Promise. */
export function render(container: Container, content: Content): void
/** Call once after registering routes or register them inside App. */
export function initWood(App: () => Awaitable<Content>, container: Container): Promise<void>
export function onUnmount(element: Element, cleanup: () => void): void

export type RouteParams = Record<string, string>
export type ErrorComponent = (props: { error: unknown }) => Awaitable<Content>
export interface RouteDefinition {
  path: string
  component: (params: RouteParams) => Awaitable<Content>
  errorComponent?: ErrorComponent
}
export function Route(props: RouteDefinition): RouteDefinition
export function Routes(props: {
  mountTo: Container
  children: readonly RouteDefinition[] | Node | readonly Node[]
  errorComponent?: ErrorComponent
}): void
export function redirect(path: string | URL): Promise<void>
export function followLink(event: MouseEvent): Promise<void> | void
export function navigateBack(): void
export function refreshPage(): Promise<void>
