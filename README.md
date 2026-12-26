## utsabpant.com

My portfolio and blog, live at [utsabpant.com](https://utsabpant.com).

The design is navy and white, with a lighter blue for what you can act on. The home page puts three projects on one stage, in `src/components/Stage.tsx`: [aws-system-design](https://github.com/utsabpanta/aws-system-design), [alarmdrill](https://github.com/utsabpanta/alarmdrill) and [tracebird](https://github.com/utsabpanta/tracebird). Their scripts are in `src/data/trace.ts` and `src/data/demos.ts`. Everything that moves can be paused from the header, and stays still for readers whose system asks for that.

### Where things are

|                        |                                                                       |
| :--------------------- | :-------------------------------------------------------------------- |
| `src/data/site.ts`     | Role, career, how I lead, what I build and the posts on the home page |
| `src/data/projects.ts` | The projects and the figures drawn from their READMEs                 |
| `src/data/trace.ts`    | The payment system and what can go wrong with it                      |
| `src/content/blog`     | Posts, in markdown                                                    |
| `src/index.css`        | The design: colors at the top, then one block per section             |

### Built with

React, TypeScript, Vite and a little Tailwind. Every page is prerendered, so it reads without JavaScript. `npm start` runs it locally and `npm run build` writes the full site to `dist`.
