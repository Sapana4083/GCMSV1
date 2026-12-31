// @ts-nocheck
        const el = id => document.getElementById(id);
        const mainIds = ['AppellantName', 'RespondentDept', 'AdvocateName', 'DecisionDate', 'DecisionType'];
        const exIds = ['ExAppellantName', 'ExRespondentDept', 'ExAdvocateName', 'ExDecisionType'];
        const empty = '<option value="">Select an option</option>';

        function clear(ids) { ids.forEach(id => el(id).value = ''); }

        // Select2 ki value badalne ke baad display refresh
        function setSelect(id, value) {
            $('#' + id).val(value).trigger('change.select2');
        }

        // Case type -> case no dropdown (generic)
        async function loadCases(typeSel, noSel, loader, decidedOnly) {
            $('#' + noSel).html(empty).trigger('change.select2');
            if (!el(typeSel).value) return;

            el(loader).style.display = 'block';
            $('#' + noSel).prop('disabled', true);
            try {
                const res = await fetch(`/CaseReopen/GetCases?caseTypeId=${el(typeSel).value}&decidedOnly=${decidedOnly}`);
                const rows = await res.json();
                $('#' + noSel)
                    .html(empty + rows.map(r => `<option value="${r.caseRegId}">${r.caseNo}</option>`).join(''))
                    .trigger('change.select2');
            } catch (e) {
                console.error(e);
                GCMS.alert('Failed to load case numbers.');
            } finally {
                el(loader).style.display = 'none';
                $('#' + noSel).prop('disabled', false);
            }
        }

        async function fillDetails(noSel, map) {
            Object.values(map).forEach(id => el(id).value = '');
            if (!el(noSel).value) return;

            const res = await fetch(`/CaseReopen/GetCaseInfo?caseRegId=${el(noSel).value}`);
            const d = await res.json();
            if (!d) { GCMS.alert('No details found for this case.'); return; }

            Object.entries(map).forEach(([key, id]) => el(id).value = d[key] || '');
        }

        // jQuery events (Select2 native change fire nahi karta)
        $('#CaseTypeId').on('change', function () {
            clear(mainIds);
            loadCases('CaseTypeId', 'CaseNo', 'caseNoLoader', true);
        });

        $('#ExCaseTypeId').on('change', function () {
            clear(exIds);
            loadCases('ExCaseTypeId', 'ExCaseNo', 'exLoader', false);
        });

        $('#CaseNo').on('change', function () {
            fillDetails('CaseNo', {
                appellantName: 'AppellantName', respondentDept: 'RespondentDept',
                advocateName: 'AdvocateName', decisionDate: 'DecisionDate', decisionType: 'DecisionType'
            });
        });

        $('#ExCaseNo').on('change', function () {
            fillDetails('ExCaseNo', {
                appellantName: 'ExAppellantName', respondentDept: 'ExRespondentDept',
                advocateName: 'ExAdvocateName', decisionType: 'ExDecisionType'
            });
        });

        function clearErrors() { el('errCaseType').textContent = ''; el('errCaseNo').textContent = ''; }

        el('btnSubmit').addEventListener('click', async () => {
            clearErrors();
            let ok = true;
            if (!el('CaseTypeId').value) { el('errCaseType').textContent = 'Case Type is required'; ok = false; }
            if (!el('CaseNo').value) { el('errCaseNo').textContent = 'Case No is required'; ok = false; }
            if (!ok) return;

            GCMS.confirm('Are you sure you want to re-open this case?', async function () {
                const exNo = el('ExCaseNo');
                const payload = {
                    caseTypeId: parseInt(el('CaseTypeId').value),
                    caseRegId: parseInt(el('CaseNo').value),
                    appellantName: el('AppellantName').value,
                    respondentDept: el('RespondentDept').value,
                    advocateName: el('AdvocateName').value,
                    existingDecisionDate: el('DecisionDate').value || null,
                    decisionType: el('DecisionType').value,
                    exCaseTypeId: el('ExCaseTypeId').value ? parseInt(el('ExCaseTypeId').value) : null,
                    exCaseNo: exNo.value ? exNo.selectedOptions[0].text : null,
                    exAppellantName: el('ExAppellantName').value,
                    exRespondentDept: el('ExRespondentDept').value,
                    exAdvocateName: el('ExAdvocateName').value,
                    exDecisionType: el('ExDecisionType').value
                };

                el('btnSubmit').disabled = true;
                try {
                    const res = await fetch('/CaseReopen/Save', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'RequestVerificationToken': document.querySelector('input[name="__RequestVerificationToken"]').value
                        },
                        body: JSON.stringify(payload)
                    });
                    const r = await res.json();
                    GCMS.alert(r.message);
                    if (r.success) resetForm();
                } catch (e) {
                    console.error(e);
                    GCMS.alert('Save failed due to a network or server error.');
                } finally {
                    el('btnSubmit').disabled = false;
                }
            });
        });

        function resetForm() {
            setSelect('CaseTypeId', '');
            setSelect('ExCaseTypeId', '');
            $('#CaseNo').html(empty).trigger('change.select2');
            $('#ExCaseNo').html(empty).trigger('change.select2');
            clear(mainIds);
            clear(exIds);
            clearErrors();
        }

        el('btnNew').addEventListener('click', resetForm);
    