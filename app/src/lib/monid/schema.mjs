export function validateProviderFields(schema,value,field="input",depth=0){
 if(!schema||typeof schema!=="object"||depth>12)return [];
 const errors=[];if(Object.hasOwn(schema,"const")&&!Object.is(schema.const,value))errors.push(`${field}: value differs from const`);
 if(Array.isArray(schema.oneOf)&&schema.oneOf.filter(branch=>validateProviderFields(branch,value,field,depth+1).length===0).length!==1)errors.push(`${field}: expected exactly one valid schema branch`);
 if(Array.isArray(schema.anyOf)&&!schema.anyOf.some(branch=>validateProviderFields(branch,value,field,depth+1).length===0))errors.push(`${field}: no matching schema branch`);
 if(Array.isArray(schema.allOf))for(const branch of schema.allOf)errors.push(...validateProviderFields(branch,value,field,depth+1));if(Array.isArray(schema.enum)&&!schema.enum.some(item=>Object.is(item,value)))errors.push(`${field}: value outside enum`);
 const types=Array.isArray(schema.type)?schema.type:schema.type?[schema.type]:[];const actual=value===null?"null":Array.isArray(value)?"array":typeof value;
 if(types.length&&!types.includes(actual)&&!(types.includes("integer")&&Number.isInteger(value)))return [...errors,`${field}: expected ${types.join(" or ")}`];
 if(typeof value==="number"){if(schema.minimum!==undefined&&value<schema.minimum)errors.push(`${field}: below minimum`);if(schema.maximum!==undefined&&value>schema.maximum)errors.push(`${field}: above maximum`);}
 if(typeof value==="string"){if(schema.minLength!==undefined&&value.length<schema.minLength)errors.push(`${field}: too short`);if(schema.maxLength!==undefined&&value.length>schema.maxLength)errors.push(`${field}: too long`);}
 if(Array.isArray(value)){if(schema.minItems!==undefined&&value.length<schema.minItems)errors.push(`${field}: too few items`);if(schema.maxItems!==undefined&&value.length>schema.maxItems)errors.push(`${field}: too many items`);value.forEach((item,index)=>errors.push(...validateProviderFields(schema.items,item,`${field}[${index}]`,depth+1)));}
 else if(value&&typeof value==="object"){for(const key of Array.isArray(schema.required)?schema.required:[])if(!Object.hasOwn(value,key)||value[key]===undefined||value[key]===null||value[key]==="")errors.push(`${field}.${key}: required`);for(const [key,item] of Object.entries(value)){const properties=schema.properties??{};if(Object.hasOwn(properties,key))errors.push(...validateProviderFields(properties[key],item,`${field}.${key}`,depth+1));else if(schema.additionalProperties===false)errors.push(`${field}.${key}: unsupported`);}}
 return errors;
}
