let populationData = [];
let editingId = null;
let detailItemId = null;
let currentPage = 1;
const itemsPerPage = 50;

let currentUser = null;
let users = JSON.parse(localStorage.getItem('users')) || [
    { username: 'admin', password: '123456', role: 'admin' }
];

const colorPalette = [
    '#f0f8ff',
    '#fff5f5',
    '#f0fff4',
    '#fffaf0',
    '#f5f0ff',
    '#f0f5ff',
    '#fff0f5',
    '#f5fff0',
    '#f0ffff',
    '#fffbf0'
];

let householdColorsCache = {};
let lastSortedData = null;
let lastSortKey = null;
let currentSearchData = null;

const domElements = {};

function loadDataFromStorage() {
    try {
        const data = localStorage.getItem('populationData');
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('读取数据失败:', error);
        return [];
    }
}

function saveDataToStorage() {
    try {
        localStorage.setItem('populationData', JSON.stringify(populationData));
    } catch (error) {
        console.error('保存数据失败:', error);
        alert('保存数据失败，请检查浏览器存储空间！');
    }
}

function cacheDomElements() {
    console.log('开始缓存DOM元素...');
    
    domElements.tableBody = document.getElementById('tableBody');
    console.log('tableBody:', domElements.tableBody);
    
    domElements.emptyMessage = document.getElementById('emptyMessage');
    console.log('emptyMessage:', domElements.emptyMessage);
    
    domElements.pagination = document.getElementById('pagination');
    console.log('pagination:', domElements.pagination);
    
    domElements.selectAllCheckbox = document.getElementById('selectAllCheckbox');
    domElements.headerCheckboxCell = document.getElementById('headerCheckboxCell');
    domElements.currentPage = document.getElementById('currentPage');
    domElements.totalPages = document.getElementById('totalPages');
    domElements.prevPage = document.getElementById('prevPage');
    domElements.nextPage = document.getElementById('nextPage');
    domElements.searchInput = document.getElementById('searchInput');
    domElements.populationForm = document.getElementById('populationForm');
    domElements.modalTitle = document.getElementById('modalTitle');
    domElements.primaryBtn = document.querySelector('.btn-primary');
    domElements.batchDeleteBtn = document.getElementById('batchDeleteBtn');
    domElements.addBtn = document.getElementById('addBtn');
    domElements.importBtn = document.getElementById('importBtn');
    domElements.userManageBtn = document.getElementById('userManageBtn');
    domElements.currentUser = document.getElementById('currentUser');
    domElements.clearAllBtn = document.getElementById('clearAllBtn');
    domElements.jumpPageInput = document.getElementById('jumpPageInput');
    domElements.jumpPageBtn = document.getElementById('jumpPageBtn');
    
    console.log('DOM元素缓存完成');
}

document.addEventListener('DOMContentLoaded', function() {
    cacheDomElements();
    
    window.addEventListener('beforeunload', function(e) {
        if (currentUser) {
            sessionStorage.removeItem('currentUser');
        }
    });
    
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    document.getElementById('userManageBtn').addEventListener('click', openUserModal);
    document.getElementById('closeUserModal').addEventListener('click', closeUserModal);
    document.getElementById('userForm').addEventListener('submit', handleAddUser);
    document.getElementById('changePasswordBtn').addEventListener('click', openChangePasswordModal);
    document.getElementById('closeChangePasswordModal').addEventListener('click', closeChangePasswordModal);
    document.getElementById('changePasswordForm').addEventListener('submit', handleChangePassword);
    document.getElementById('closeResetPasswordModal').addEventListener('click', closeResetPasswordModal);
    document.getElementById('resetPasswordForm').addEventListener('submit', handleResetPassword);
    
    domElements.batchDeleteBtn.addEventListener('click', handleBatchDelete);
    domElements.selectAllCheckbox.addEventListener('change', handleSelectAll);
    domElements.clearAllBtn.addEventListener('click', handleClearAll);
    
    domElements.addBtn.addEventListener('click', openModal);
    document.getElementById('closeModal').addEventListener('click', closeModal);
    domElements.populationForm.addEventListener('submit', handleSubmit);
    document.getElementById('closeDetailModal').addEventListener('click', closeDetailModal);
    document.getElementById('detailEditBtn').addEventListener('click', handleDetailEdit);
    document.getElementById('detailDeleteBtn').addEventListener('click', handleDetailDelete);
    document.getElementById('resetBtn').addEventListener('click', resetForm);
    
    const searchBtn = document.getElementById('searchBtn');
    console.log('搜索按钮元素:', searchBtn);
    if (searchBtn) {
        searchBtn.addEventListener('click', handleSearch);
        console.log('搜索按钮事件监听器已绑定');
    } else {
        console.error('搜索按钮元素未找到！');
    }
    
    document.getElementById('clearSearchBtn').addEventListener('click', clearSearch);
    document.getElementById('exportBtn').addEventListener('click', exportToExcel);
    domElements.importBtn.addEventListener('click', function() {
        document.getElementById('importFile').click();
    });
    document.getElementById('importFile').addEventListener('change', importFromExcel);
    domElements.searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    
    document.getElementById('idNumber').addEventListener('input', function() {
        autoFillFromIdNumber(this.value);
    });
    
    domElements.prevPage.addEventListener('click', function() {
        if (currentPage > 1) {
            currentPage--;
            renderTable(currentSearchData || populationData);
            domElements.selectAllCheckbox.checked = false;
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });
    
    domElements.nextPage.addEventListener('click', function() {
        const dataToRender = currentSearchData || populationData;
        const totalPages = Math.ceil(dataToRender.length / itemsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            renderTable(dataToRender);
            domElements.selectAllCheckbox.checked = false;
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });
    
    domElements.jumpPageBtn.addEventListener('click', handleJumpPage);
    domElements.jumpPageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleJumpPage();
        }
    });
    
    initCustomSelect('specialPersonnel');
    
    checkLogin();
});

function handleSubmit(e) {
    e.preventDefault();
    
    const formData = {
        id: editingId || Date.now(),
        householdName: document.getElementById('householdName').value.trim(),
        name: document.getElementById('name').value.trim(),
        gender: document.getElementById('gender').value,
        idNumber: document.getElementById('idNumber').value.trim(),
        age: document.getElementById('age').value,
        phoneNumber: document.getElementById('phoneNumber').value.trim(),
        relation: document.getElementById('relation').value.trim(),
        currentAddress: document.getElementById('currentAddress').value.trim(),
        registeredAddress: document.getElementById('registeredAddress').value.trim(),
        politicalStatus: document.getElementById('politicalStatus').value,
        ethnicity: document.getElementById('ethnicity').value.trim(),
        personnelStatus: document.getElementById('personnelStatus').value,
        education: document.getElementById('education').value,
        region: document.getElementById('region').value.trim(),
        basicInfo: document.getElementById('basicInfo').value.trim(),
        specialPersonnel: document.getElementById('specialPersonnel').value.trim(),
        verifyDate: document.getElementById('verifyDate').value,
        gridArea: document.getElementById('gridArea').value.trim(),
        gridMember: document.getElementById('gridMember').value.trim(),
        contactMethod: document.getElementById('contactMethod').value.trim(),
        remark: document.getElementById('remark').value.trim()
    };
    
    if (editingId) {
        const index = populationData.findIndex(item => item.id === editingId);
        if (index !== -1) {
            populationData[index] = formData;
        }
        editingId = null;
    } else {
        populationData.push(formData);
    }
    
    saveData();
    currentSearchData = null;
    lastSortedData = null;
    lastSortKey = null;
    currentPage = 1;
    renderTable();
    closeModal();
}

function saveData() {
    localStorage.setItem('populationData', JSON.stringify(populationData));
    lastSortedData = null;
    lastSortKey = null;
}

function renderTable(data = populationData) {
    const tableBody = domElements.tableBody;
    const emptyMessage = domElements.emptyMessage;
    const pagination = domElements.pagination;
    
    tableBody.innerHTML = '';
    
    if (data.length === 0) {
        emptyMessage.classList.add('show');
        pagination.classList.add('hidden');
        return;
    }
    
    emptyMessage.classList.remove('show');
    pagination.classList.remove('hidden');
    
    const isAdmin = currentUser && currentUser.role === 'admin';
    
    const selectAllCheckbox = domElements.selectAllCheckbox;
    const headerCheckboxCell = domElements.headerCheckboxCell;
    
    if (selectAllCheckbox) {
        if (isAdmin) {
            selectAllCheckbox.classList.remove('hidden');
        } else {
            selectAllCheckbox.classList.add('hidden');
        }
    }
    
    if (headerCheckboxCell) {
        if (isAdmin) {
            headerCheckboxCell.classList.remove('hidden');
        } else {
            headerCheckboxCell.classList.add('hidden');
        }
    }
    
    const sortKey = data.map(item => item.householdName || '').join('|');
    
    if (lastSortKey !== sortKey || lastSortedData !== data) {
        lastSortedData = [...data].sort((a, b) => {
            const nameA = a.householdName || '';
            const nameB = b.householdName || '';
            
            if (nameA === nameB) {
                return 0;
            }
            
            if (!nameA) {
                return 1;
            }
            
            if (!nameB) {
                return -1;
            }
            
            return nameA.localeCompare(nameB, 'zh-CN');
        });
        
        householdColorsCache = {};
        let colorIndex = 0;
        
        lastSortedData.forEach(item => {
            const householdName = item.householdName || '';
            if (!householdColorsCache[householdName]) {
                householdColorsCache[householdName] = colorPalette[colorIndex % colorPalette.length];
                colorIndex++;
            }
        });
        
        lastSortKey = sortKey;
    }
    
    const sortedData = lastSortedData;
    
    const totalPages = Math.ceil(sortedData.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageData = sortedData.slice(startIndex, endIndex);
    
    domElements.currentPage.textContent = currentPage;
    domElements.totalPages.textContent = totalPages;
    domElements.prevPage.disabled = currentPage === 1;
    domElements.nextPage.disabled = currentPage === totalPages;
    domElements.jumpPageInput.max = totalPages;
    domElements.jumpPageInput.placeholder = `1-${totalPages}`;
    
    const fragment = document.createDocumentFragment();
    
    pageData.forEach((item, index) => {
        const row = document.createElement('tr');
        row.style.cursor = 'pointer';
        row.style.backgroundColor = householdColorsCache[item.householdName || ''] || '#ffffff';
        
        const getCellClass = (text, maxLength = 15, veryLongLength = 30) => {
            if (!text) return '';
            if (text.length > veryLongLength) return 'very-long-text';
            if (text.length > maxLength) return 'long-text';
            return '';
        };
        
        let rowHtml = '';
        if (isAdmin) {
            rowHtml = `<td class="col-checkbox"><input type="checkbox" class="row-checkbox" data-id="${item.id}"></td>`;
        }
        
        row.innerHTML = `
            ${rowHtml}
            <td class="col-index">${startIndex + index + 1}</td>
            <td class="col-name ${getCellClass(item.householdName, 10, 20)}">${escapeHtml(item.householdName || '')}</td>
            <td class="col-name ${getCellClass(item.name, 10, 20)}">${escapeHtml(item.name || '')}</td>
            <td class="${getCellClass(item.idNumber, 18, 18)}">${escapeHtml(item.idNumber || '')}</td>
            <td class="${getCellClass(item.phoneNumber, 15, 20)}">${escapeHtml(item.phoneNumber || '')}</td>
            <td class="${getCellClass(item.relation, 10, 20)}">${escapeHtml(item.relation || '')}</td>
            <td class="${getCellClass(item.currentAddress, 20, 40)}">${escapeHtml(item.currentAddress || '')}</td>
            <td class="${getCellClass(item.personnelStatus, 10, 20)}">${escapeHtml(item.personnelStatus || '')}</td>
            <td class="${getCellClass(item.gridArea, 15, 30)}">${escapeHtml(item.gridArea || '')}</td>
        `;
        
        if (isAdmin) {
            const checkbox = row.querySelector('.row-checkbox');
            checkbox.addEventListener('click', (e) => {
                e.stopPropagation();
                updateBatchDeleteButton();
            });
        }
        
        row.addEventListener('click', () => showDetail(item.id));
        
        fragment.appendChild(row);
    });
    
    tableBody.appendChild(fragment);
    
    if (isAdmin) {
        updateBatchDeleteButton();
    }
}

function editItem(id) {
    const item = populationData.find(data => data.id === id);
    if (item) {
        editingId = id;
        document.getElementById('householdName').value = item.householdName;
        document.getElementById('name').value = item.name;
        document.getElementById('gender').value = item.gender;
        document.getElementById('idNumber').value = item.idNumber;
        document.getElementById('age').value = item.age;
        document.getElementById('phoneNumber').value = item.phoneNumber;
        document.getElementById('relation').value = item.relation;
        document.getElementById('currentAddress').value = item.currentAddress;
        document.getElementById('registeredAddress').value = item.registeredAddress;
        document.getElementById('politicalStatus').value = item.politicalStatus;
        document.getElementById('ethnicity').value = item.ethnicity;
        document.getElementById('personnelStatus').value = item.personnelStatus;
        document.getElementById('education').value = item.education;
        document.getElementById('region').value = item.region;
        document.getElementById('basicInfo').value = item.basicInfo;
        document.getElementById('specialPersonnel').value = item.specialPersonnel;
        document.getElementById('verifyDate').value = item.verifyDate;
        document.getElementById('gridArea').value = item.gridArea || '';
        document.getElementById('gridMember').value = item.gridMember;
        document.getElementById('contactMethod').value = item.contactMethod;
        document.getElementById('remark').value = item.remark || '';
        
        document.getElementById('modalTitle').textContent = '编辑人口信息';
        document.querySelector('.btn-primary').textContent = '保存';
        
        openModal();
    }
}

function deleteItem(id) {
    if (confirm('确定要删除这条记录吗？')) {
        populationData = populationData.filter(item => item.id !== id);
        saveData();
        currentSearchData = null;
        lastSortedData = null;
        lastSortKey = null;
        currentPage = 1;
        renderTable();
        updateBatchDeleteButton();
        
        if (editingId === id) {
            resetForm();
        }
    }
}

function handleSearch() {
    console.log('handleSearch 被调用');
    console.log('搜索输入框:', domElements.searchInput);
    console.log('搜索输入框的值:', domElements.searchInput.value);
    console.log('populationData 长度:', populationData.length);
    
    const searchTerm = domElements.searchInput.value.trim().toLowerCase();
    
    if (!searchTerm) {
        console.log('搜索词为空，清除搜索');
        currentSearchData = null;
        lastSortedData = null;
        lastSortKey = null;
        renderTable();
        return;
    }
    
    console.log('开始搜索，搜索词:', searchTerm);
    const filteredData = populationData.filter(item => 
        (item.name && item.name.toLowerCase().includes(searchTerm)) ||
        (item.idNumber && item.idNumber.toLowerCase().includes(searchTerm)) ||
        (item.phoneNumber && item.phoneNumber.toLowerCase().includes(searchTerm)) ||
        (item.householdName && item.householdName.toLowerCase().includes(searchTerm))
    );
    
    console.log('搜索结果数量:', filteredData.length);
    console.log('搜索结果:', filteredData);
    
    if (filteredData.length === 0) {
        console.log('搜索结果为空，显示所有数据');
        currentSearchData = null;
        lastSortedData = null;
        lastSortKey = null;
        renderTable();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
        currentSearchData = filteredData;
        renderTable(filteredData);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

function clearSearch() {
    domElements.searchInput.value = '';
    currentPage = 1;
    currentSearchData = null;
    lastSortedData = null;
    lastSortKey = null;
    renderTable();
    if (domElements.selectAllCheckbox) {
        domElements.selectAllCheckbox.checked = false;
    }
    if (domElements.jumpPageInput) {
        domElements.jumpPageInput.value = '';
    }
}

function handleJumpPage() {
    const dataToRender = currentSearchData || populationData;
    const totalPages = Math.ceil(dataToRender.length / itemsPerPage);
    
    const jumpPage = parseInt(domElements.jumpPageInput.value);
    
    if (isNaN(jumpPage) || jumpPage < 1 || jumpPage > totalPages) {
        alert(`请输入有效的页码（1-${totalPages}）`);
        return;
    }
    
    currentPage = jumpPage;
    renderTable(dataToRender);
    domElements.selectAllCheckbox.checked = false;
    domElements.jumpPageInput.value = '';
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetForm() {
    domElements.populationForm.reset();
    editingId = null;
    domElements.modalTitle.textContent = '添加人口信息';
    domElements.primaryBtn.textContent = '添加';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function exportToExcel() {
    if (populationData.length === 0) {
        alert('暂无数据可导出！');
        return;
    }
    
    const headers = ['序号', '户主姓名', '姓名', '性别', '身份证号码', '年龄', '电话号码', '与户主关系', '现住地址', '户籍地址', '政治面貌', '民族', '人员状态', '文化程度', '所属区域', '基本信息', '特殊人员', '核实日期', '所属网格', '网格员', '联系方式', '备注'];
    
    const rows = populationData.map((item, index) => {
        return [
            index + 1,
            escapeCsv(item.householdName),
            escapeCsv(item.name),
            escapeCsv(item.gender),
            '="' + escapeCsv(item.idNumber) + '"',
            escapeCsv(item.age),
            escapeCsv(item.phoneNumber),
            escapeCsv(item.relation),
            escapeCsv(item.currentAddress),
            escapeCsv(item.registeredAddress),
            escapeCsv(item.politicalStatus),
            escapeCsv(item.ethnicity),
            escapeCsv(item.personnelStatus),
            escapeCsv(item.education),
            escapeCsv(item.region),
            escapeCsv(item.basicInfo),
            escapeCsv(item.specialPersonnel),
            escapeCsv(item.verifyDate),
            escapeCsv(item.gridArea || ''),
            escapeCsv(item.gridMember),
            escapeCsv(item.contactMethod),
            escapeCsv(item.remark || '')
        ].join(',');
    });
    
    const csvContent = '\uFEFF' + headers.join(',') + '\n' + rows.join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const timestamp = `${year}${month}${day}_${hours}${minutes}${seconds}`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', `人口信息_${timestamp}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function importFromExcel(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    console.log('开始导入文件:', file.name, '大小:', file.size, '类型:', file.type);
    
    const reader = new FileReader();
    
    reader.onload = function(e) {
        try {
            console.log('文件读取成功，开始解析...');
            const data = new Uint8Array(e.target.result);
            
            if (data.length === 0) {
                alert('文件为空！请检查文件是否正确。');
                return;
            }
            
            console.log('数据长度:', data.length);
            
            const workbook = XLSX.read(data, { type: 'array' });
            console.log('工作簿读取成功，工作表数量:', workbook.SheetNames.length);
            
            if (workbook.SheetNames.length === 0) {
                alert('文件中没有工作表！请检查文件格式。');
                return;
            }
            
            const firstSheetName = workbook.SheetNames[0];
            console.log('使用工作表:', firstSheetName);
            
            const worksheet = workbook.Sheets[firstSheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
            console.log('解析数据行数:', jsonData.length);
            
            if (jsonData.length === 0) {
                alert('文件为空或无法读取数据！\n\n可能的原因：\n1. 文件确实为空\n2. 文件格式不正确\n3. 文件已损坏\n\n建议：\n- 请确保文件是 .xlsx、.xls 或 .csv 格式\n- 检查文件是否可以正常打开\n- 尝试重新导出文件');
                return;
            }
            
            if (jsonData.length < 2) {
                alert('文件格式不正确！\n\n文件只有表头，没有数据行。\n\n请确保文件包含：\n1. 第一行：表头（列名）\n2. 第二行起：数据内容');
                return;
            }
            
            const headers = jsonData[0];
            console.log('表头:', headers);
            
            if (!headers || headers.length === 0) {
                alert('文件表头为空！\n\n请确保第一行包含列名，例如：户主姓名、姓名、身份证号码等。');
                return;
            }
            
            const headerMapping = {
                '序号': 'index',
                '户主姓名': 'householdName',
                '姓名': 'name',
                '性别': 'gender',
                '身份证号码': 'idNumber',
                '年龄': 'age',
                '电话号码': 'phoneNumber',
                '与户主关系': 'relation',
                '现住地址': 'currentAddress',
                '户籍地址': 'registeredAddress',
                '政治面貌': 'politicalStatus',
                '民族': 'ethnicity',
                '人员状态': 'personnelStatus',
                '文化程度': 'education',
                '所属区域': 'region',
                '基本信息': 'basicInfo',
                '特殊人员': 'specialPersonnel',
                '核实日期': 'verifyDate',
                '所属网格': 'gridArea',
                '网格员': 'gridMember',
                '联系方式': 'contactMethod',
                '备注': 'remark'
            };
            
            const importedData = [];
            const skippedData = [];
            const skippedReasons = [];
            
            for (let i = 1; i < jsonData.length; i++) {
                const row = jsonData[i];
                
                if (!row || row.length === 0) {
                    skippedData.push(i);
                    skippedReasons.push('第' + (i + 1) + '行：空行');
                    continue;
                }
                
                const item = {
                    id: Date.now() + i
                };
                
                for (let j = 0; j < headers.length; j++) {
                    const header = headers[j];
                    const field = headerMapping[header];
                    if (field && row[j] !== undefined) {
                        item[field] = String(row[j] || '').trim();
                    }
                }
                
                const name = item.name || '';
                const idNumber = item.idNumber || '';
                
                if (!name || name.length === 0) {
                    skippedData.push(i);
                    skippedReasons.push('第' + (i + 1) + '行：姓名为空');
                    continue;
                }
                
                if (!idNumber || idNumber.length === 0) {
                    skippedData.push(i);
                    skippedReasons.push('第' + (i + 1) + '行：身份证号码为空');
                    continue;
                }
                
                const idNumberClean = idNumber.replace(/["'=]/g, '');
                if (idNumberClean.length !== 18 && idNumberClean.length !== 15) {
                    skippedData.push(i);
                    skippedReasons.push('第' + (i + 1) + '行：身份证号码格式不正确（应为15或18位）');
                    continue;
                }
                
                item.idNumber = idNumberClean;
                
                if (item.age) {
                    const ageNum = parseInt(item.age);
                    if (isNaN(ageNum) || ageNum < 0 || ageNum > 150) {
                        item.age = '';
                    } else {
                        item.age = ageNum;
                    }
                }
                
                importedData.push(item);
            }
            
            let message = '';
            if (importedData.length > 0) {
                message += `成功解析 ${importedData.length} 条有效数据`;
            }
            if (skippedData.length > 0) {
                message += `\n跳过 ${skippedData.length} 条格式不匹配的数据`;
            }
            
            if (importedData.length === 0) {
                alert('未找到有效数据！\n\n' + skippedReasons.slice(0, 5).join('\n') + (skippedReasons.length > 5 ? '\n...' : ''));
                return;
            }
            
            if (confirm(message + '\n\n是否继续导入有效数据？')) {
                populationData = [...populationData, ...importedData];
                localStorage.setItem('populationData', JSON.stringify(populationData));
                currentPage = 1;
                currentSearchData = null;
                lastSortedData = null;
                lastSortKey = null;
                renderTable();
                
                let resultMessage = `成功导入 ${importedData.length} 条数据！`;
                if (skippedData.length > 0) {
                    resultMessage += `\n\n已跳过 ${skippedData.length} 条格式不匹配的数据，原因如下：\n`;
                    resultMessage += skippedReasons.slice(0, 10).join('\n');
                    if (skippedReasons.length > 10) {
                        resultMessage += `\n...及其他 ${skippedReasons.length - 10} 条`;
                    }
                    resultMessage += '\n\n跳过的数据可以通过手动方式修改录入。';
                }
                alert(resultMessage);
            }
        } catch (error) {
            console.error('导入失败:', error);
            alert('文件解析失败！\n\n错误信息：' + error.message + '\n\n可能的原因：\n1. 文件格式不正确（请使用 .xlsx、.xls 或 .csv 格式）\n2. 文件已损坏\n3. SheetJS 库未正确加载\n\n建议：\n- 检查浏览器控制台查看详细错误\n- 尝试重新导出 Excel 文件\n- 确保使用正确的文件格式');
        }
    };
    
    reader.onerror = function(error) {
        console.error('文件读取失败:', error);
        alert('文件读取失败！\n\n可能的原因：\n1. 文件正在被其他程序占用\n2. 文件权限不足\n3. 文件路径不正确\n\n建议：\n- 关闭其他可能打开该文件的程序\n- 检查文件权限\n- 尝试重新选择文件');
    };
    
    if (file.name.endsWith('.csv')) {
        reader.readAsText(file, 'UTF-8');
    } else {
        reader.readAsArrayBuffer(file);
    }
    
    e.target.value = '';
}

function escapeCsv(text) {
    if (!text) return '';
    const str = String(text);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
}

function autoFillFromIdNumber(idNumber) {
    idNumber = idNumber.trim();
    
    if (idNumber.length !== 18) {
        return;
    }
    
    const genderCode = parseInt(idNumber.charAt(16));
    const gender = genderCode % 2 === 0 ? '女' : '男';
    document.getElementById('gender').value = gender;
    
    const birthYear = parseInt(idNumber.substring(6, 10));
    const birthMonth = parseInt(idNumber.substring(10, 12)) - 1;
    const birthDay = parseInt(idNumber.substring(12, 14));
    
    const today = new Date();
    let age = today.getFullYear() - birthYear;
    
    const birthDate = new Date(birthYear, birthMonth, birthDay);
    if (today < birthDate) {
        age--;
    }
    
    document.getElementById('age').value = age;
}

function closeModal() {
    const modal = document.getElementById('formModal');
    modal.classList.remove('show');
    setTimeout(() => {
        resetForm();
    }, 300);
}

function openModal() {
    const modal = document.getElementById('formModal');
    modal.classList.add('show');
    document.getElementById('householdName').focus();
}

function initCustomSelect(selectId) {
    const container = document.getElementById(selectId + 'Container');
    const input = document.getElementById(selectId);
    const dropdown = document.getElementById(selectId + 'Dropdown');
    const options = dropdown.querySelectorAll('.select-option');
    
    input.addEventListener('click', function(e) {
        e.stopPropagation();
        dropdown.classList.toggle('show');
    });
    
    options.forEach(option => {
        option.addEventListener('click', function(e) {
            e.stopPropagation();
            const value = this.getAttribute('data-value');
            
            let currentValue = input.value.trim();
            if (currentValue) {
                input.value = currentValue + ';' + value;
            } else {
                input.value = value;
            }
        });
    });
    
    document.addEventListener('click', function(e) {
        if (!container.contains(e.target)) {
            dropdown.classList.remove('show');
        }
    });
}

function setSelectedOptions(selectId, value) {
    const select = document.getElementById(selectId);
    const values = value ? value.split(',') : [];
    for (let i = 0; i < select.options.length; i++) {
        select.options[i].selected = values.includes(select.options[i].value);
    }
}

function hideLoading() {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.style.opacity = '0';
        setTimeout(() => {
            loadingOverlay.style.display = 'none';
        }, 300);
    }
}

function checkLogin() {
    const savedUser = JSON.parse(sessionStorage.getItem('currentUser'));
    if (savedUser) {
        currentUser = savedUser;
        showMainInterface();
    } else {
        showLoginInterface();
    }
}

function showLoginInterface() {
    document.getElementById('loginContainer').style.display = 'flex';
    document.getElementById('mainContainer').style.display = 'none';
    hideLoading();
}

function showMainInterface() {
    console.log('showMainInterface 被调用');
    console.log('当前 populationData:', populationData);
    
    const loginContainer = document.getElementById('loginContainer');
    const mainContainer = document.getElementById('mainContainer');
    
    console.log('loginContainer:', loginContainer);
    console.log('mainContainer:', mainContainer);
    
    if (loginContainer) {
        loginContainer.style.display = 'none';
        console.log('登录容器已隐藏');
    }
    
    if (mainContainer) {
        mainContainer.style.display = 'block';
        console.log('主容器已显示');
    }
    
    domElements.currentUser.textContent = `当前用户：${currentUser.username} (${currentUser.role === 'admin' ? '管理员' : '普通账号'})`;
    
    updateUIByRole();
    
    console.log('正在加载数据...');
    populationData = loadDataFromStorage();
    console.log('数据加载完成，记录数:', populationData.length);
    
    console.log('准备渲染表格，数据长度:', populationData.length);
    renderTable();
}

function updateUIByRole() {
    const isAdmin = currentUser.role === 'admin';
    
    domElements.addBtn.style.display = isAdmin ? 'block' : 'none';
    domElements.importBtn.style.display = isAdmin ? 'block' : 'none';
    domElements.userManageBtn.style.display = isAdmin ? 'block' : 'none';
    domElements.batchDeleteBtn.style.display = isAdmin ? 'block' : 'none';
    domElements.clearAllBtn.style.display = isAdmin ? 'block' : 'none';
}

function handleLogin(e) {
    e.preventDefault();
    
    console.log('handleLogin 被调用');
    
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    
    console.log('用户名:', username);
    console.log('密码:', password);
    console.log('用户列表:', users);
    
    const user = users.find(u => u.username === username && u.password === password);
    
    console.log('找到的用户:', user);
    
    if (user) {
        currentUser = user;
        sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
        console.log('登录成功，准备显示主界面');
        showMainInterface();
        document.getElementById('loginForm').reset();
    } else {
        alert('用户名或密码错误！');
    }
}

function handleLogout() {
    if (confirm('确定要退出登录吗？')) {
        currentUser = null;
        sessionStorage.removeItem('currentUser');
        showLoginInterface();
    }
}

function openUserModal() {
    document.getElementById('userModal').classList.add('show');
    renderUserTable();
}

function closeUserModal() {
    document.getElementById('userModal').classList.remove('show');
    document.getElementById('userForm').reset();
}

function renderUserTable() {
    const userTableBody = document.getElementById('userTableBody');
    userTableBody.innerHTML = '';
    
    users.forEach(user => {
        const row = document.createElement('tr');
        const isAdmin = currentUser && currentUser.role === 'admin';
        const resetButton = isAdmin && user.username !== currentUser.username ? 
            `<button class="btn btn-reset-password" onclick="openResetPasswordModal('${user.username}')">重置密码</button>` : '';
        const deleteButton = user.username !== 'admin' ? 
            `<button class="btn btn-danger" onclick="deleteUser('${user.username}')">删除</button>` : '';
        
        row.innerHTML = `
            <td>${escapeHtml(user.username)}</td>
            <td>${user.role === 'admin' ? '管理员' : '普通账号'}</td>
            <td>
                <div class="action-buttons">
                    ${resetButton}
                    ${deleteButton}
                </div>
            </td>
        `;
        userTableBody.appendChild(row);
    });
}

function handleAddUser(e) {
    e.preventDefault();
    
    const username = document.getElementById('newUsername').value.trim();
    const password = document.getElementById('newPassword').value.trim();
    const role = document.getElementById('userRole').value;
    
    if (users.find(u => u.username === username)) {
        alert('用户名已存在！');
        return;
    }
    
    users.push({ username, password, role });
    localStorage.setItem('users', JSON.stringify(users));
    
    renderUserTable();
    document.getElementById('userForm').reset();
    alert('用户添加成功！');
}

function deleteUser(username) {
    if (confirm(`确定要删除用户 "${username}" 吗？`)) {
        users = users.filter(u => u.username !== username);
        localStorage.setItem('users', JSON.stringify(users));
        renderUserTable();
    }
}

function openChangePasswordModal() {
    document.getElementById('changePasswordModal').classList.add('show');
    document.getElementById('changePasswordForm').reset();
}

function closeChangePasswordModal() {
    document.getElementById('changePasswordModal').classList.remove('show');
    document.getElementById('changePasswordForm').reset();
}

function handleChangePassword(e) {
    e.preventDefault();
    
    const oldPassword = document.getElementById('oldPassword').value.trim();
    const newPassword1 = document.getElementById('newPassword1').value.trim();
    const newPassword2 = document.getElementById('newPassword2').value.trim();
    
    if (oldPassword !== currentUser.password) {
        alert('原密码错误！');
        return;
    }
    
    if (newPassword1 !== newPassword2) {
        alert('两次输入的新密码不一致！');
        return;
    }
    
    if (newPassword1.length < 6) {
        alert('新密码长度不能少于6位！');
        return;
    }
    
    currentUser.password = newPassword1;
    sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    const userIndex = users.findIndex(u => u.username === currentUser.username);
    if (userIndex !== -1) {
        users[userIndex].password = newPassword1;
        localStorage.setItem('users', JSON.stringify(users));
    }
    
    closeChangePasswordModal();
    alert('密码修改成功！');
}

function openResetPasswordModal(username) {
    document.getElementById('resetUsername').value = username;
    document.getElementById('resetUsernameDisplay').value = username;
    document.getElementById('resetNewPassword').value = '';
    document.getElementById('resetPasswordModal').classList.add('show');
}

function closeResetPasswordModal() {
    document.getElementById('resetPasswordModal').classList.remove('show');
    document.getElementById('resetPasswordForm').reset();
}

function handleResetPassword(e) {
    e.preventDefault();
    
    const username = document.getElementById('resetUsername').value;
    const newPassword = document.getElementById('resetNewPassword').value.trim();
    
    if (newPassword.length < 6) {
        alert('密码长度不能少于6位！');
        return;
    }
    
    const userIndex = users.findIndex(u => u.username === username);
    if (userIndex !== -1) {
        users[userIndex].password = newPassword;
        localStorage.setItem('users', JSON.stringify(users));
        
        if (currentUser.username === username) {
            currentUser.password = newPassword;
            sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
        }
        
        closeResetPasswordModal();
        alert(`用户 "${username}" 的密码重置成功！`);
    } else {
        alert('用户不存在！');
    }
}

function showDetail(id) {
    const item = populationData.find(data => data.id === id);
    if (!item) return;
    
    detailItemId = id;
    
    const isAdmin = currentUser && currentUser.role === 'admin';
    
    const detailContent = `
        <div class="detail-sections">
            <div class="detail-section">
                <div class="detail-section-title">基本信息</div>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>户主姓名</label>
                        <span class="highlight-value">${escapeHtml(item.householdName || '')}</span>
                    </div>
                    <div class="detail-item">
                        <label>姓名</label>
                        <span class="highlight-value">${escapeHtml(item.name || '')}</span>
                    </div>
                    <div class="detail-item">
                        <label>性别</label>
                        <span>${escapeHtml(item.gender || '')}</span>
                    </div>
                    <div class="detail-item">
                        <label>年龄</label>
                        <span>${escapeHtml(item.age || '')}</span>
                    </div>
                    <div class="detail-item full-width">
                        <label>身份证号码</label>
                        <span class="id-number">${escapeHtml(item.idNumber || '')}</span>
                    </div>
                    <div class="detail-item full-width">
                        <label>电话号码</label>
                        <span class="phone-number">${escapeHtml(item.phoneNumber || '')}</span>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <div class="detail-section-title">关系与地址</div>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>与户主关系</label>
                        <span>${escapeHtml(item.relation || '')}</span>
                    </div>
                    <div class="detail-item full-width">
                        <label>现住地址</label>
                        <span>${escapeHtml(item.currentAddress || '')}</span>
                    </div>
                    <div class="detail-item full-width">
                        <label>户籍地址</label>
                        <span>${escapeHtml(item.registeredAddress || '')}</span>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <div class="detail-section-title">其他信息</div>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>政治面貌</label>
                        <span>${escapeHtml(item.politicalStatus || '')}</span>
                    </div>
                    <div class="detail-item">
                        <label>民族</label>
                        <span>${escapeHtml(item.ethnicity || '')}</span>
                    </div>
                    <div class="detail-item">
                        <label>人员状态</label>
                        <span class="status-badge">${escapeHtml(item.personnelStatus || '')}</span>
                    </div>
                    <div class="detail-item">
                        <label>文化程度</label>
                        <span>${escapeHtml(item.education || '')}</span>
                    </div>
                    <div class="detail-item">
                        <label>所属区域</label>
                        <span>${escapeHtml(item.region || '')}</span>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <div class="detail-section-title">特殊信息</div>
                <div class="detail-grid">
                    <div class="detail-item full-width">
                        <label>基本信息</label>
                        <span>${escapeHtml(item.basicInfo || '')}</span>
                    </div>
                    <div class="detail-item full-width">
                        <label>特殊人员</label>
                        <span class="special-tags">${escapeHtml(item.specialPersonnel || '')}</span>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <div class="detail-section-title">网格信息</div>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>核实日期</label>
                        <span>${escapeHtml(item.verifyDate || '')}</span>
                    </div>
                    <div class="detail-item">
                        <label>所属网格</label>
                        <span>${escapeHtml(item.gridArea || '')}</span>
                    </div>
                    <div class="detail-item">
                        <label>网格员</label>
                        <span>${escapeHtml(item.gridMember || '')}</span>
                    </div>
                    <div class="detail-item full-width">
                        <label>网格员联系方式</label>
                        <span>${escapeHtml(item.contactMethod || '')}</span>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <div class="detail-section-title">备注</div>
                <div class="detail-grid">
                    <div class="detail-item full-width">
                        <label>备注信息</label>
                        <span class="remark-text">${escapeHtml(item.remark || '')}</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('detailContent').innerHTML = detailContent;
    
    const detailActions = document.querySelector('.detail-actions');
    detailActions.style.display = isAdmin ? 'flex' : 'none';
    
    document.getElementById('detailModal').classList.add('show');
}

function closeDetailModal() {
    document.getElementById('detailModal').classList.remove('show');
    detailItemId = null;
}

document.getElementById('detailModal').addEventListener('click', function(e) {
    if (e.target === this) {
        closeDetailModal();
    }
});

function handleDetailEdit() {
    if (detailItemId) {
        closeDetailModal();
        editItem(detailItemId);
    }
}

function handleDetailDelete() {
    if (detailItemId) {
        closeDetailModal();
        deleteItem(detailItemId);
    }
}

function handleSelectAll(e) {
    const checkboxes = document.querySelectorAll('.row-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.checked = e.target.checked;
    });
    updateBatchDeleteButton();
}

function updateBatchDeleteButton() {
    const checkboxes = document.querySelectorAll('.row-checkbox');
    const checkedBoxes = document.querySelectorAll('.row-checkbox:checked');
    const batchDeleteBtn = document.getElementById('batchDeleteBtn');
    
    if (checkedBoxes.length > 0) {
        batchDeleteBtn.disabled = false;
        batchDeleteBtn.textContent = `批量删除 (${checkedBoxes.length})`;
    } else {
        batchDeleteBtn.disabled = true;
        batchDeleteBtn.textContent = '批量删除';
    }
}

function handleBatchDelete() {
    const checkboxes = document.querySelectorAll('.row-checkbox:checked');
    
    if (checkboxes.length === 0) {
        alert('请先选择要删除的记录！');
        return;
    }
    
    if (confirm(`确定要删除选中的 ${checkboxes.length} 条记录吗？\n\n此操作不可恢复！`)) {
        const idsToDelete = Array.from(checkboxes).map(checkbox => parseInt(checkbox.dataset.id));
        
        populationData = populationData.filter(item => !idsToDelete.includes(item.id));
        localStorage.setItem('populationData', JSON.stringify(populationData));
        
        const totalPages = Math.ceil(populationData.length / itemsPerPage);
        if (currentPage > totalPages && totalPages > 0) {
            currentPage = totalPages;
        }
        
        currentSearchData = null;
        lastSortedData = null;
        lastSortKey = null;
        renderTable();
        updateBatchDeleteButton();
        
        alert(`成功删除 ${idsToDelete.length} 条记录！`);
    }
}

function handleClearAll() {
    if (populationData.length === 0) {
        alert('当前没有数据可清空！');
        return;
    }
    
    const message = `确定要清空所有 ${populationData.length} 条数据吗？\n\n此操作不可恢复！\n\n请输入 "确认" 来继续操作：`;
    const confirmation = prompt(message);
    
    if (confirmation === '确认') {
        populationData = [];
        localStorage.removeItem('populationData');
        currentPage = 1;
        currentSearchData = null;
        lastSortedData = null;
        lastSortKey = null;
        householdColorsCache = {};
        
        renderTable();
        updateBatchDeleteButton();
        
        if (domElements.jumpPageInput) {
            domElements.jumpPageInput.value = '';
        }
        
        alert('已成功清空所有数据！');
    } else if (confirmation !== null) {
        alert('输入不正确，操作已取消！');
    }
}