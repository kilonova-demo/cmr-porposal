function n(c,t,a){const e=URL.createObjectURL(new Blob([t],{type:a}));Object.assign(document.createElement("a"),{href:e,download:c}).click(),setTimeout(()=>URL.revokeObjectURL(e),1e3)}function r(c,t){const a=e=>`"${String(e).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}"`;n(c,`\uFEFF${t.map(e=>e.map(a).join(";")).join(`\r
`)}`,"text/csv")}export{r as a,n as d};
