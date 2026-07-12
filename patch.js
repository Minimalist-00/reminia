const fs = require('fs');
const file = 'src/app/memories/page.tsx';
let content = fs.readFileSync(file, 'utf8');

// The logic to replace for List View
const listTarget = `          {(() => {
            let currentYearGroup = '';
            let currentMonthGroup = '';
            return sortedMemories.map((memory, index) => {
              const displayableTitle = memory.title || t('タイトルなし');
              
              const dateToUse = sortBy.startsWith('created_at') ? memory.created_at : memory.happened_at;
              let yearStr = t('不明');
              let monthStr = '';
              if (dateToUse) {
                const yearMatch = dateToUse.match(/^(\\d{4})/);
                if (yearMatch) {
                  yearStr = yearMatch[1];
                }
                const monthMatch = dateToUse.match(/^\\d{4}-(\\d{2})/);
                if (monthMatch) {
                  const monthNum = parseInt(monthMatch[1], 10);
                  monthStr = \`\${monthNum}月\`;
                }
              }

              const isYearChanged = yearStr !== currentYearGroup;
              if (isYearChanged) {
                currentYearGroup = yearStr;
                currentMonthGroup = '';
              }

              const isMonthChanged = monthStr !== currentMonthGroup;
              if (isMonthChanged) {
                currentMonthGroup = monthStr;
              }

              return (
                <React.Fragment key={memory.id}>
                  {isYearChanged && (
                    <div className={\`col-span-full flex items-center gap-4 mb-2 \${index > 0 ? 'mt-6' : ''}\`}>
                      <div className="text-2xl font-bold opacity-90">{yearStr}{yearStr !== t('不明') ? t('年') : ''}</div>
                      <div className="flex-1 h-[2px] bg-foreground/10"></div>
                    </div>
                  )}
                  {isMonthChanged && monthStr && (
                    <div className={\`col-span-full flex items-center gap-4 mb-2 \${isYearChanged ? 'mt-1' : 'mt-4'}\`}>
                      <div className="text-lg font-bold opacity-75">{t(monthStr)}</div>
                    </div>
                  )}`;

const listReplacement = `          {(() => {
            const yearGroups: { yearStr: string; months: { monthStr: string; items: any[] }[] }[] = [];
            sortedMemories.forEach(memory => {
              const dateToUse = sortBy.startsWith('created_at') ? memory.created_at : memory.happened_at;
              let yearStr = t('不明');
              let monthStr = '';
              if (dateToUse) {
                const yearMatch = dateToUse.match(/(20\\d{2})/);
                if (yearMatch) {
                  yearStr = yearMatch[1];
                  const monthMatch = dateToUse.match(/^\\d{4}[-/.年](\\d{1,2})(?:月)?/);
                  if (monthMatch) {
                    monthStr = \`\${parseInt(monthMatch[1], 10)}月\`;
                  } else if (!/^\\d{4}$/.test(dateToUse.trim())) {
                    const d = new Date(dateToUse);
                    if (!isNaN(d.getTime())) monthStr = \`\${d.getMonth() + 1}月\`;
                  }
                }
              }
              let yGroup = yearGroups.find(g => g.yearStr === yearStr);
              if (!yGroup) {
                yGroup = { yearStr, months: [] };
                yearGroups.push(yGroup);
              }
              let mGroup = yGroup.months.find(m => m.monthStr === monthStr);
              if (!mGroup) {
                mGroup = { monthStr, items: [] };
                yGroup.months.push(mGroup);
              }
              mGroup.items.push(memory);
            });

            return yearGroups.map((yGroup, yIndex) => (
              <React.Fragment key={yGroup.yearStr}>
                <div className={\`col-span-full flex items-center gap-4 mb-2 \${yIndex > 0 ? 'mt-6' : ''}\`}>
                  <div className="text-2xl font-bold opacity-90">{yGroup.yearStr}{yGroup.yearStr !== t('不明') ? t('年') : ''}</div>
                  <div className="flex-1 h-[2px] bg-foreground/10"></div>
                </div>
                {yGroup.months.map((mGroup, mIndex) => (
                  <React.Fragment key={mGroup.monthStr}>
                    {mGroup.monthStr && (
                      <div className={\`col-span-full flex items-center gap-4 mb-2 \${mIndex === 0 ? 'mt-1' : 'mt-4'}\`}>
                        <div className="text-lg font-bold opacity-75">{t(mGroup.monthStr)}</div>
                      </div>
                    )}
                    {mGroup.items.map(memory => {
                      const displayableTitle = memory.title || t('タイトルなし');
                      return (
                        <React.Fragment key={memory.id}>`;

// The logic to replace for Card View
const cardTarget = `          {(() => {
            let currentYearGroup = '';
            let currentMonthGroup = '';
            return sortedMemories.map((memory, index) => {
              const dateToUse = sortBy.startsWith('created_at') ? memory.created_at : memory.happened_at;
              let yearStr = t('不明');
              let monthStr = '';
              if (dateToUse) {
                const yearMatch = dateToUse.match(/^(\\d{4})/);
                if (yearMatch) {
                  yearStr = yearMatch[1];
                }
                const monthMatch = dateToUse.match(/^\\d{4}-(\\d{2})/);
                if (monthMatch) {
                  const monthNum = parseInt(monthMatch[1], 10);
                  monthStr = \`\${monthNum}月\`;
                }
              }

              const isYearChanged = yearStr !== currentYearGroup;
              if (isYearChanged) {
                currentYearGroup = yearStr;
                currentMonthGroup = '';
              }

              const isMonthChanged = monthStr !== currentMonthGroup;
              if (isMonthChanged) {
                currentMonthGroup = monthStr;
              }

              return (
                <React.Fragment key={memory.id}>
                  {isYearChanged && (
                    <div className={\`col-span-full flex items-center gap-4 mb-2 \${index > 0 ? 'mt-6' : ''}\`}>
                      <div className="text-xl font-bold opacity-90">{yearStr}{yearStr !== t('不明') ? t('年') : ''}</div>
                      <div className="flex-1 h-[2px] bg-foreground/10"></div>
                    </div>
                  )}
                  {isMonthChanged && monthStr && (
                    <div className={\`col-span-full flex items-center gap-4 mb-1 \${isYearChanged ? 'mt-0' : 'mt-3'}\`}>
                      <div className="text-sm font-bold opacity-75">{t(monthStr)}</div>
                    </div>
                  )}`;

const cardReplacement = `          {(() => {
            const yearGroups: { yearStr: string; months: { monthStr: string; items: any[] }[] }[] = [];
            sortedMemories.forEach(memory => {
              const dateToUse = sortBy.startsWith('created_at') ? memory.created_at : memory.happened_at;
              let yearStr = t('不明');
              let monthStr = '';
              if (dateToUse) {
                const yearMatch = dateToUse.match(/(20\\d{2})/);
                if (yearMatch) {
                  yearStr = yearMatch[1];
                  const monthMatch = dateToUse.match(/^\\d{4}[-/.年](\\d{1,2})(?:月)?/);
                  if (monthMatch) {
                    monthStr = \`\${parseInt(monthMatch[1], 10)}月\`;
                  } else if (!/^\\d{4}$/.test(dateToUse.trim())) {
                    const d = new Date(dateToUse);
                    if (!isNaN(d.getTime())) monthStr = \`\${d.getMonth() + 1}月\`;
                  }
                }
              }
              let yGroup = yearGroups.find(g => g.yearStr === yearStr);
              if (!yGroup) {
                yGroup = { yearStr, months: [] };
                yearGroups.push(yGroup);
              }
              let mGroup = yGroup.months.find(m => m.monthStr === monthStr);
              if (!mGroup) {
                mGroup = { monthStr, items: [] };
                yGroup.months.push(mGroup);
              }
              mGroup.items.push(memory);
            });

            return yearGroups.map((yGroup, yIndex) => (
              <React.Fragment key={yGroup.yearStr}>
                <div className={\`col-span-full flex items-center gap-4 mb-2 \${yIndex > 0 ? 'mt-6' : ''}\`}>
                  <div className="text-xl font-bold opacity-90">{yGroup.yearStr}{yGroup.yearStr !== t('不明') ? t('年') : ''}</div>
                  <div className="flex-1 h-[2px] bg-foreground/10"></div>
                </div>
                {yGroup.months.map((mGroup, mIndex) => (
                  <React.Fragment key={mGroup.monthStr}>
                    {mGroup.monthStr && (
                      <div className={\`col-span-full flex items-center gap-4 mb-1 \${mIndex === 0 ? 'mt-0' : 'mt-3'}\`}>
                        <div className="text-sm font-bold opacity-75">{t(mGroup.monthStr)}</div>
                      </div>
                    )}
                    {mGroup.items.map(memory => {
                      return (
                        <React.Fragment key={memory.id}>`;


if (content.includes(listTarget)) {
  content = content.replace(listTarget, listReplacement);
} else {
  console.log("Could not find list target!");
}

if (content.includes(cardTarget)) {
  content = content.replace(cardTarget, cardReplacement);
} else {
  console.log("Could not find card target!");
}

// We also need to add closing tags for the maps.
// Find the end of the list view block
// It ends with:
//               );
//             });
//           })()}
// We need to change it to:
//                       </React.Fragment>
//                     );
//                   })}
//                 </React.Fragment>
//               ))}
//             </React.Fragment>
//           ))}
//         })()}

content = content.replace(
`                  </Card>
                </React.Fragment>
              );
            });
          })()}`,
`                  </Card>
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                ))}
              </React.Fragment>
            ));
          })()}`
);

content = content.replace(
`                    )}
                  </div>
                </React.Fragment>
              );
            });
          })()}`,
`                    )}
                  </div>
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                ))}
              </React.Fragment>
            ));
          })()}`
);

fs.writeFileSync(file, content, 'utf8');
console.log("Done");
