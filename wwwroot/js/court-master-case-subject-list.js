// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblCaseSubject').DataTable({

                dom: 'lBfrtip',

                responsive: true,
                autoWidth: false,

                pageLength: 10,

                lengthMenu: [
                    [10, 25, 50, 100],
                    [10, 25, 50, 100]
                ],

                paging: true,
                searching: true,
                ordering: true,
                info: true,

                columnDefs: [{
                    responsivePriority: 1,
                    targets: 6
                },
                {
                    responsivePriority: 2,
                    targets: 0
                }
                ],

                buttons: [{
                    extend: 'print',
                    title: 'Case Subject Master'
                },
                {
                    extend: 'excelHtml5',
                    title: 'Case Subject Master'
                }
                ]
            });

        });
        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblCaseSubject");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;
            a.download = 'CaseSubjectMaster.xls';

            a.click();

        });

        var caseSubjectModal = new bootstrap.Modal(
            document.getElementById('caseSubjectModal')
        );

        // ── Add Case Subject ─────────────────────────────────────
        $("#btnAddCaseSubject").click(function() {
            $("#CaseSubjectId").val('');
            $("#Subject").val('');
            $("#SubjectHi").val('');
            $("#errSubject").text('');
            $("#errSubjectHi").text('');
            $("#InActive").prop("checked", false);
            caseSubjectModal.show();
        });

        

        // ── Edit Case Subject ────────────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");

            $.ajax({
                url: '/CourtMaster/GetCaseSubject',
                type: 'GET',
                data: {
                    id: id
                },
                success: function(data) {

                    console.log(data);

                    if (!data) {
                        GCMS.alert("No data returned from server");
                        return;
                    }

                    $("#CaseSubjectId").val(data.caseSubjectId);
                    $("#Subject").val(data.subject);
                    $("#SubjectHi").val(data.subjectHi);
                    $("#InActive").prop(
                        "checked",
                        data.inActive === "T"
                    );
                    $("#errSubject").text('');
                    $("#errSubjectHi").text('');
                    caseSubjectModal.show();
                }
            });
        });

        // ── Save Case Subject ────────────────────────────────────
        $("#btnSave").click(function() {

            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errSubject").text('');
            $("#errSubjectHi").text('');

            if ($("#Subject").val().trim() === "") {
                $("#errSubject").text("Case Subject (In English) is required");
                isValid = false;
            }

            if ($("#SubjectHi").val().trim() === "") {
                $("#errSubjectHi").text("Case Subject (In Hindi) is required");
                isValid = false;
            }

            if (!isValid)
                return;

            
            $.ajax({
                url: '/CourtMaster/SaveCaseSubject',
                type: 'POST',
                headers: {
                    RequestVerificationToken: token
                },
                data: {
                    CaseSubjectId: $("#CaseSubjectId").val() || 0,
                    Subject: $("#Subject").val(),
                    SubjectHi: $("#SubjectHi").val(),
                    InActive: $("#InActive").is(":checked") ? "T" : "F"
                },

                success: function(r) {
                    if (r.success) {
                        caseSubjectModal.hide();
                        location.reload();
                    } else {
                        GCMS.alert(r.message);
                    }
                },
                error: function() {
                    GCMS.alert("Save Failed");
                }
            });
        });

    