// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblDesignation').DataTable({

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
                    targets: 7
                },
                {
                    responsivePriority: 2,
                    targets: 0
                }
                ],

                buttons: [{
                    extend: 'print',
                    title: 'Designation Master'
                },
                {
                    extend: 'excelHtml5',
                    title: 'Designation Master'
                }
                ]
            });

        });
        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblDesignation");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;
            a.download = 'DesignationMaster.xls';

            a.click();

        });

        var designationModal = new bootstrap.Modal(
            document.getElementById('designationModal')
        );

        // ── Add Designation ─────────────────────────────────────
        $("#btnAddDesignation").click(function() {
            $("#CmRcsatDesignTmpId").val('');
            $("#DesgName").val('');
            $("#DesgNameHi").val('');
            $("#DesgCode").val('');
            $("#errDesgName").text('');
            $("#errDesgNameHi").text('');
            $("#InActive").prop("checked", false);
            designationModal.show();
        });

        

        // ── Edit Designation ────────────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");

            $.ajax({
                url: '/CourtMaster/GetDesignation',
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

                    $("#CmRcsatDesignTmpId").val(data.cmRcsatDesignTmpId);
                    $("#DesgName").val(data.desgName);
                    $("#DesgNameHi").val(data.desgNameHi);
                    $("#DesgCode").val(data.desgCode);
                    $("#InActive").prop(
                        "checked",
                        data.InActive === "1"
                    );
                    $("#errDesgName").text('');
                    $("#errDesgNameHi").text('');
                    designationModal.show();
                }
            });
        });

        // ── Save Designation ────────────────────────────────────
        $("#btnSave").click(function() {

            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errDesgName").text('');
            $("#errDesgNameHi").text('');

            if ($("#DesgName").val().trim() === "") {
                $("#errDesgName").text("Designation Name is required");
                isValid = false;
            }

            if ($("#DesgNameHi").val().trim() === "") {
                $("#errDesgNameHi").text("Designation Name Hindi is required");
                isValid = false;
            }

            if (!isValid)
                return;

            
            $.ajax({
                url: '/CourtMaster/SaveDesignation',
                type: 'POST',
                headers: {
                    RequestVerificationToken: token
                },
                data: {
                    CmRcsatDesignTmpId: $("#CmRcsatDesignTmpId").val() || 0,
                    DesgName: $("#DesgName").val(),
                    DesgNameHi: $("#DesgNameHi").val(),
                    InActive: $("#InActive").is(":checked") ? "1" : "0"
                },

                success: function(r) {
                    if (r.success) {
                        designationModal.hide();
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

    