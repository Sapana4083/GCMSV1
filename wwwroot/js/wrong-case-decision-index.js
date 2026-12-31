// @ts-nocheck
const wrongCaseDecisionConfig = JSON.parse(document.getElementById("wrongCaseDecisionConfig").textContent);

        $(document).ready(function () {

            const caseNumbersUrl =
                wrongCaseDecisionConfig.caseNumbersUrl;

            const caseDetailsUrl =
                wrongCaseDecisionConfig.caseDetailsUrl;

            function clearDetails() {
                $('#AppellantName').val('');
                $('#RespondentDepartment').val('');
                $('#AdvocateName').val('');
                $('#DecisionDate').val('');
                $('#DecisionType').val('');
            }

            function resetCaseNo() {
                $('#CaseNo').empty().append(
                    $('<option>', {
                        value: '',
                        text: 'Select an option'
                    })
                );
            }

            // Case Type change -> Load Case Numbers
            $('#CaseType').on('change', function () {

                const caseType = $(this).val();

                resetCaseNo();
                clearDetails();

                if (!caseType) return;

                $.ajax({
                    url: caseNumbersUrl,
                    type: 'GET',
                    data: { caseType: caseType },
                    success: function (data) {

                        data.forEach(function (item) {
                            $('#CaseNo').append(
                                $('<option>', {
                                    value: item.value,
                                    text: item.text
                                })
                            );
                        });
                    },
                    error: function () {
                        GCMS.alert('Unable to load case numbers.');
                    }
                });
            });

            // Case Number change -> Load Details
            $('#CaseNo').on('change', function () {

                const caseNo = $(this).val();

                clearDetails();

                if (!caseNo) return;

                $.ajax({
                    url: caseDetailsUrl,
                    type: 'GET',
                    data: {
                        caseType: $('#CaseType').val(),
                        caseNo: caseNo
                    },
                    success: function (data) {

                        if (!data) return;

                        $('#AppellantName').val(
                            data.appellantName ?? ''
                        );

                        $('#RespondentDepartment').val(
                            data.respondentDepartment ?? ''
                        );

                        $('#AdvocateName').val(
                            data.advocateName ?? ''
                        );

                        $('#DecisionDate').val(
                            data.decisionDate ?? ''
                        );

                        $('#DecisionType').val(
                            data.decisionType ?? ''
                        );
                    },
                    error: function () {
                        GCMS.alert('Unable to load case details.');
                    }
                });
            });

            // New button - Clear Form
            $('#btnNew').on('click', function () {
                $('#caseDecisionForm')[0].reset();
                resetCaseNo();
                clearDetails();
            });

            $('#btnSearch').on('click', function () {
                $('#CaseType').focus();
            });

            // Prevent accidental duplicate submission
            $('#caseDecisionForm').on('submit', function (e) {
                e.preventDefault();

                if (!$('#CaseType').val() || !$('#CaseNo').val()) {
                    GCMS.alert('Please select Case Type and Case No.', 'warning');
                    return false;
                }

                var form = this;
                GCMS.confirm(
                    'Are you sure you want to make this case undecided?',
                    function () { form.submit(); }
                );
            });
        });
    