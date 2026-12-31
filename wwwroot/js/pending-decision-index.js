// @ts-nocheck
        // Decision page ka URL yaha badlo
        const decisionUrl = '/CaseDecision/Index?caseId=';

        let dt = null;
        const el = id => document.getElementById(id);

        const esc = v => String(v ?? '')
            .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
            .replace(/</g, '&lt;').replace(/>/g, '&gt;');

        function buildRow(r, i) {
            return '<tr>'
                + '<td>' + (i + 1) + '</td>'
                + '<td>' + esc(r.caseNo) + '</td>'
                + '<td>' + esc(r.oldCaseNo) + '</td>'
                + '<td>' + esc(r.caseType) + '</td>'
                + '<td>' + esc(r.caseSubject) + '</td>'
                + '<td>' + esc(r.casePurpose) + '</td>'
                + '<td>' + esc(r.benchType) + '</td>'
                + '<td>' + esc(r.hearingDate) + '</td>'
                + '<td><span class="text-danger fw-bold">Case Not Decided</span></td>'
                + '<td><a href="' + decisionUrl + r.caseRegId + '">Click the Link for Case Decision Make</a></td>'
                + '</tr>';
        }

        function initTable() {
            dt = $('#tblPending').DataTable({
                dom: 'lBfrtip',
                responsive: true,
                autoWidth: false,
                pageLength: 10,
                lengthMenu: [[10, 25, 50, 100], [10, 25, 50, 100]],
                paging: true,
                searching: true,
                ordering: true,
                info: true,
                buttons: [
                    { extend: 'print', title: 'Cases Pending For Decision' },
                    { extend: 'excelHtml5', title: 'Cases Pending For Decision' }
                ]
            });
        }

        el('btnSearch').addEventListener('click', async () => {
            el('errCaseType').textContent = '';
            el('errYear').textContent = '';

            const typeId = el('CaseTypeId').value;
            const year = el('Year').value;
            let ok = true;
            if (!typeId) { el('errCaseType').textContent = 'Case Type is required'; ok = false; }
            if (!year) { el('errYear').textContent = 'Year is required'; ok = false; }
            if (!ok) return;

            try {
                const res = await fetch(`/PendingDecision/Search?caseTypeId=${typeId}&year=${year}`);
                const r = await res.json();

                if (dt) { dt.destroy(); dt = null; }

                if (!r.success) {
                    el('pendingRows').innerHTML = '<tr><td colspan="10" class="text-center text-danger py-4">' + esc(r.message) + '</td></tr>';
                    return;
                }

                if (!r.data.length) {
                    el('pendingRows').innerHTML = '<tr><td colspan="10" class="text-center text-muted py-4">No records found.</td></tr>';
                    el('paramsInfo').style.display = 'none';
                    return;
                }

                el('pendingRows').innerHTML = r.data.map(buildRow).join('');
                el('paramsInfo').style.display = 'block';
                el('paramsInfo').textContent =
                    `Case Type: ${el('CaseTypeId').selectedOptions[0].text}; Year: ${year}; Rows: ${r.data.length}`;
                initTable();
            } catch (e) {
                console.error(e);
                GCMS.alert('Unable to fetch data.');
            }
        });

        el('btnClear').addEventListener('click', () => {
            el('CaseTypeId').value = '';
            el('Year').value = '';
            el('errCaseType').textContent = '';
            el('errYear').textContent = '';
            el('paramsInfo').style.display = 'none';
            if (dt) { dt.destroy(); dt = null; }
            el('pendingRows').innerHTML =
                '<tr><td colspan="10" class="text-center text-muted py-4">Select Case Type and Year, then click Search.</td></tr>';
        });

        el('btnPrint').addEventListener('click', () => window.print());

        el('btnExcel').addEventListener('click', () => {
            const html = el('tblPending').outerHTML;
            const a = document.createElement('a');
            a.href = 'data:application/vnd.ms-excel,' + encodeURIComponent(html);
            a.download = 'CasesPendingForDecision.xls';
            a.click();
        });
    