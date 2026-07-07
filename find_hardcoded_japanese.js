const fs = require('fs');
const path = require('path');

function walkSync(currentDirPath, callback) {
    fs.readdirSync(currentDirPath).forEach(function (name) {
        var filePath = path.join(currentDirPath, name);
        var stat = fs.statSync(filePath);
        if (stat.isFile() && filePath.endsWith('.tsx')) {
            callback(filePath, stat);
        } else if (stat.isDirectory() && name !== 'node_modules' && name !== '.next') {
            walkSync(filePath, callback);
        }
    });
}

// Very basic search: look for lines with Japanese chars that do not contain `t(`
walkSync(path.join(__dirname, 'src'), function(filePath, stat) {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    lines.forEach((line, i) => {
        // Skip comments
        if (line.trim().startsWith('//') || line.trim().startsWith('/*') || line.trim().startsWith('*')) return;
        if (/[ぁ-んァ-ン一-龥]/.test(line)) {
            if (!line.includes('t(')) {
                console.log(filePath + ':' + (i+1) + ' ' + line.trim());
            }
        }
    });
});
