const fs = require('fs');
const path = require('path');

function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

function processDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        if (!file.endsWith('.java')) continue;
        const filepath = path.join(dir, file);
        let content = fs.readFileSync(filepath, 'utf8');
        
        if (!content.includes('@Data')) continue;
        
        content = content.replace('import lombok.Data;\n', '');
        content = content.replace('@Data\n', '');
        
        // Extract fields
        const lines = content.split('\n');
        const fields = [];
        for (let line of lines) {
            line = line.trim();
            if (line.startsWith('private ') && line.endsWith(';')) {
                // private String name;
                // private String status = "SCHEDULED";
                const parts = line.replace(';', '').split('=')[0].trim().split(' ');
                const type = parts[1];
                const name = parts[2];
                fields.push({ type, name });
            }
        }
        
        let methods = '\n';
        for (const f of fields) {
            methods += `    public ${f.type} get${capitalize(f.name)}() { return ${f.name}; }\n`;
            methods += `    public void set${capitalize(f.name)}(${f.type} ${f.name}) { this.${f.name} = ${f.name}; }\n`;
        }
        
        content = content.replace(/}\s*$/, methods + '}\n');
        fs.writeFileSync(filepath, content);
    }
}

processDir('backend/src/main/java/com/hospital/model');
processDir('backend/src/main/java/com/hospital/dto');
console.log('Fixed Lombok');
