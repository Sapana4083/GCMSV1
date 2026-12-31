// @ts-nocheck
        const el = id => document.getElementById(id);
        const errIds = ['errManualNo', 'errReceivingDate', 'errCaveatType', 'errAdvocate', 'errImpugnedDate', 'errDept', 'errDesignation'];
        const today = () => new Date().toISOString().slice(0, 10);
        let duplicate = false;

        function setDefaults() {
            el('ReceivingDate').value = today();
            el('ImpugnedDate').value = today();
        }

        function clearErrors() { errIds.forEach(id => el(id).textContent = ''); }

        // Duplicate check (Action 2)
        el('ManualNo').addEventListener('blur', async function () {
            duplicate = false;
            el('errManualNo').textContent = '';
            const v = this.value.trim();
            if (!v) return;

            try {
                const res = await fetch(`/CaveatRegistration/CheckNumber?manualNumber=${encodeURIComponent(v)}`);
                const d = await res.json();
                if (d.exists) {
                    duplicate = true;
                    el('errManualNo').textContent = 'Manual Caveat Number already exists.';
                }
            } catch (e) { console.error(e); }
        });

        el('btnSubmit').addEventListener('click', async () => {
            clearErrors();
            let ok = true;
            const need = (id, err, msg) => { if (!el(id).value.trim()) { el(err).textContent = msg; ok = false; } };

            need('ManualNo', 'errManualNo', 'Manual Caveat Number is required');
            need('ReceivingDate', 'errReceivingDate', 'Receiving Date is required');
            need('CaveatType', 'errCaveatType', 'Caveater Type is required');
            need('AdvocateId', 'errAdvocate', 'Advocate Name is required');
            need('ImpugnedDate', 'errImpugnedDate', 'Impugned Order Date is required');
            need('IssuerDeptId', 'errDept', 'Department Name is required');
            need('DesignationId', 'errDesignation', 'Designation is required');

            if (duplicate) { el('errManualNo').textContent = 'Manual Caveat Number already exists.'; ok = false; }
            if (!ok) return;

            const num = v => v ? parseInt(v) : null;
            const payload = {
                manualCaveatNumber: el('ManualNo').value.trim(),
                receivingDate: el('ReceivingDate').value,
                caveatType: el('CaveatType').value,
                advocateId: num(el('AdvocateId').value),
                impugnedOrderDate: el('ImpugnedDate').value,
                issuerDeptId: num(el('IssuerDeptId').value),
                employeeName: el('EmployeeName').value.trim() || null,
                designationId: num(el('DesignationId').value)
            };

            el('btnSubmit').disabled = true;
            try {
                const res = await fetch('/CaveatRegistration/Save', {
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

        function resetForm() {
            ['ManualNo', 'CaveatType', 'AdvocateId', 'IssuerDeptId', 'EmployeeName', 'DesignationId']
                .forEach(id => el(id).value = '');
            duplicate = false;
            clearErrors();
            setDefaults();
        }

        el('btnNew').addEventListener('click', resetForm);
        setDefaults();
    