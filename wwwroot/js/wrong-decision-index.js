// @ts-nocheck
        const el = id => document.getElementById(id);
        const detailIds = ['AppellantName', 'RespondentDept', 'AdvocateName', 'DecisionDate', 'DecisionType'];

        function clearDetails() { detailIds.forEach(id => el(id).value = ''); }
        function clearErrors() { el('errCaseType').textContent = ''; el('errCaseNo').textContent = ''; }

        el('CaseTypeId').addEventListener('change', async function () {
            el('CaseNo').innerHTML = '<option value="">Select an option</option>';
            clearDetails();
            if (!this.value) return;

            el('caseNoLoader').style.display = 'block';
            el('CaseNo').disabled = true;
            try {
                const res = await fetch(`/WrongDecision/GetCases?caseTypeId=${this.value}`);
                const rows = await res.json();
                let html = '<option value="">Select an option</option>';
                rows.forEach(r => html += `<option value="${r.caseRegId}">${r.caseNo}</option>`);
                el('CaseNo').innerHTML = html;
            } catch (e) {
                console.error(e);
                GCMS.alert('Failed to load case numbers.');
            } finally {
                el('caseNoLoader').style.display = 'none';
                el('CaseNo').disabled = false;
            }
        });

        el('CaseNo').addEventListener('change', async function () {
            clearDetails();
            if (!this.value) return;

            const res = await fetch(`/WrongDecision/GetCaseDetails?caseRegId=${this.value}`);
            const d = await res.json();
            if (!d) { GCMS.alert('No details found for this case.'); return; }

            el('AppellantName').value = d.appellantName || '';
            el('RespondentDept').value = d.respondentDept || '';
            el('AdvocateName').value = d.advocateName || '';
            el('DecisionDate').value = d.decisionDate || '';
            el('DecisionType').value = d.decisionType || '';
        });

        el('btnSubmit').addEventListener('click', async () => {
            clearErrors();
            let ok = true;
            if (!el('CaseTypeId').value) { el('errCaseType').textContent = 'Case Type is required'; ok = false; }
            if (!el('CaseNo').value) { el('errCaseNo').textContent = 'Case No is required'; ok = false; }
            if (!ok) return;

            GCMS.confirm('Are you sure you want to make this case decision undecided?', async function () {
                const payload = {
                    caseTypeId: parseInt(el('CaseTypeId').value),
                    caseRegId: parseInt(el('CaseNo').value),
                    caseNo: el('CaseNo').selectedOptions[0].text,
                    appellantName: el('AppellantName').value,
                    respondentDept: el('RespondentDept').value,
                    advocateName: el('AdvocateName').value,
                    decisionDate: el('DecisionDate').value,
                    decisionType: el('DecisionType').value
                };

                el('btnSubmit').disabled = true;
                try {
                    const res = await fetch('/WrongDecision/Save', {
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
            el('CaseTypeId').value = '';
            el('CaseNo').innerHTML = '<option value="">Select an option</option>';
            clearDetails();
            clearErrors();
        }

        el('btnNew').addEventListener('click', resetForm);
    