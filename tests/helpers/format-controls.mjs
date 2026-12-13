export async function chooseOutput(page,value){
 const names={horizontal:'Horizontal 16:9',vertical:'Vertical 9:16',portrait:'Retrato 4:5',square:'Cuadrado 1:1'};
 const selector=page.getByRole('combobox',{name:'Formato de salida',exact:true});
 await selector.click();await page.getByRole('option',{name:names[value],exact:true}).click();
}
