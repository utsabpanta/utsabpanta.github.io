## utsabpant.com

My portfolio and blog, live at [utsabpant.com](https://utsabpant.com).

The design is navy and white, with a lighter blue for what you can act on. The home page opens with a payment that visitors try to charge twice. `src/lib/payments.ts` checks every way that can go, and `npm test` checks the checker before each build. Below it, two projects share a stage: [alarmdrill](https://github.com/utsabpanta/alarmdrill) and [tracebird](https://github.com/utsabpanta/tracebird). Everything that moves can be paused from the header, and stays still for readers whose system asks for that.

### Where things are

|                        |                                                                       |
| :--------------------- | :-------------------------------------------------------------------- |
| `src/data/site.ts`     | Role, career, how I lead, what I build and the posts on the home page |
| `src/data/projects.ts` | The projects and the figures drawn from their READMEs                 |
| `src/lib/payments.ts`  | The payment, and every way it can go                                  |
| `src/data/demos.ts`    | What the two projects show on the stage                               |
| `src/content/blog`     | Posts, in markdown                                                    |
| `src/index.css`        | The design: colors at the top, then one block per section             |

### Built with

React, TypeScript, Vite and a little Tailwind. Every page is prerendered, so all but the demos works without JavaScript. `npm start` runs it locally and `npm run build` writes the full site to `dist`.
