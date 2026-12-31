// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblRcsatDepartment').DataTable({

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

                buttons: [{
                    extend: 'print',
                    title: 'RCSAT Department Master'
                },
                {
                    extend: 'excelHtml5',
                    title: 'RCSAT Department Master'
                }
                ]
            });

        });
        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblRcsatDepartment");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;
            a.download = 'RcsatDepartmentMaster.xls';

            a.click();

        });

        var rcsatDepartmentModal = new bootstrap.Modal(
            document.getElementById('rcsatDepartmentModal')
        );

        // ── Add ─────────────────────────────────────
        $("#btnAddRcsatDepartment").click(function() {
            $("#CmRcsatDeptId").val('');
            $("#DeptName").val('');
            $("#DeptNameHi").val('');
            $("#DepEngHi").val('');
            $("#Email").val('');
            $("#errDeptName").text('');
            $("#InActive").prop("checked", false);
            rcsatDepartmentModal.show();
        });

        

        // ── Edit ────────────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");

            $.ajax({
                url: '/CourtMaster/GetRcsatDepartment',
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

                    $("#CmRcsatDeptId").val(data.cmRcsatDeptId);
                    $("#DeptName").val(data.deptName);
                    $("#DeptNameHi").val(data.deptNameHi);
                    $("#DepEngHi").val(data.depEngHi);
                    $("#InActive").prop(
                        "checked",
                        data.inActive === "T"
                    );
                    $("#errDeptName").text('');
                    rcsatDepartmentModal.show();
                }
            });
        });

        // ── Save ────────────────────────────────────
        $("#btnSave").click(function() {

            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errDeptName").text('');

            if ($("#DeptName").val().trim() === "") {
                $("#errDeptName").text("Department Name in English is required");
                isValid = false;
            }

            if (!isValid)
                return;

            
            $.ajax({
                url: '/CourtMaster/SaveRcsatDepartment',
                type: 'POST',
                headers: {
                    RequestVerificationToken: token
                },
                data: {
                    CmRcsatDeptId: $("#CmRcsatDeptId").val() || 0,
                    DeptName: $("#DeptName").val(),
                    DeptNameHi: $("#DeptNameHi").val(),
                    DepEngHi: $("#DepEngHi").val(),
                    Email: $("#Email").val(),
                    InActive: $("#InActive").is(":checked") ? "T" : "F"
                },

                success: function(r) {
                    if (r.success) {
                        rcsatDepartmentModal.hide();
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

    