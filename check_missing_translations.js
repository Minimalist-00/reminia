const fs = require('fs');
const path = require('path');

const enJsonPath = path.join(__dirname, 'src/locales/en.json');
const enJson = JSON.parse(fs.readFileSync(enJsonPath, 'utf8'));

function walkSync(currentDirPath, callback) {
    fs.readdirSync(currentDirPath).forEach(function (name) {
        var filePath = path.join(currentDirPath, name);
        var stat = fs.statSync(filePath);
        if (stat.isFile() && (filePath.endsWith('.tsx') || filePath.endsWith('.ts'))) {
            callback(filePath, stat);
        } else if (stat.isDirectory() && name !== 'node_modules' && name !== '.next') {
            walkSync(filePath, callback);
        }
    });
}

const missing = new Set();
walkSync(path.join(__dirname, 'src'), function(filePath, stat) {
    const content = fs.readFileSync(filePath, 'utf8');
    const regex = /t\(['"](.*?)['"]/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
        const key = match[1];
        if (!enJson.hasOwnProperty(key)) {
            missing.add(key);
        }
    }
});
console.log([...missing]);
